import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { db } from '@/db';
import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import * as schema from '@/db/schema';
import { adminGuard, escapeLikePattern, localeField, paginate, paginationInput, uuidField } from '@/core/action-contract';
import { MODERATION_STATES, moderation } from '@/core/moderation';
import { blogLoaders } from '@/modules/blog/loaders';
import { saveCategoryInput, savePostInput, submitCommentInput } from '@/modules/blog/validation';
import { intake } from '@/core/intake-policy';

export const blogActions = {

  // BLOG POSTS
  // -------------------------------------------------
  listBlogPosts: defineAction({
    input: z.object({ ...paginationInput, publishedOnly: z.boolean().default(false), search: z.string().optional(), categoryId: uuidField.optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);
      const escapedSearch = input.search ? escapeLikePattern(input.search.trim()) : undefined;

      const publishedCond = input.publishedOnly ? eq(schema.blogPosts.isPublished, true) : undefined;
      const slugSearchCond = escapedSearch ? ilike(schema.blogPosts.slug, `%${escapedSearch}%`) : undefined;

      // When searching, also check blog post translations titles via subquery approach
      let postIdsFromTranslations: string[] = [];
      if (escapedSearch) {
        const titleMatches = await db.select({ postId: schema.blogPostTranslations.postId })
          .from(schema.blogPostTranslations)
          .where(ilike(schema.blogPostTranslations.title, `%${escapedSearch}%`));
        postIdsFromTranslations = titleMatches.map(r => r.postId);
      }

      const buildConditions = (includeSearch: boolean) => {
        if (!includeSearch) return publishedCond;
        const searchTermConds = escapedSearch
          ? (postIdsFromTranslations.length > 0
            ? or(slugSearchCond, inArray(schema.blogPosts.id, postIdsFromTranslations))
            : slugSearchCond)
          : undefined;
        return publishedCond && searchTermConds ? and(publishedCond, searchTermConds) : publishedCond ?? searchTermConds;
      };

      if (input.categoryId) {
        const links = await db.select({ postId: schema.blogPostCategories.postId })
          .from(schema.blogPostCategories)
          .where(eq(schema.blogPostCategories.categoryId, input.categoryId));
        if (links.length === 0) {
          return { items: [], total: 0, page: input.page, totalPages: 0 };
        }
        return db.select().from(schema.blogPosts)
          .where(and(buildConditions(true), inArray(schema.blogPosts.id, links.map(l => l.postId))))
          .orderBy(desc(schema.blogPosts.createdAt)).limit(limit).offset(offset)
          .then(async (rows) => {
            const allTranslations = await db.select().from(schema.blogPostTranslations);
            const authors = await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user);
            const categoryLinks = await db.select({
              postId: schema.blogPostCategories.postId,
              slug: schema.blogCategories.slug,
            }).from(schema.blogPostCategories)
              .leftJoin(schema.blogCategories, eq(schema.blogPostCategories.categoryId, schema.blogCategories.id));
            const [total] = await db.select({ value: count() }).from(schema.blogPosts)
              .where(and(buildConditions(true), inArray(schema.blogPosts.id, links.map(l => l.postId))));
            return {
              items: rows.map(r => ({
                ...r,
                authorName: authors.find(a => a.id === r.authorId)?.name ?? '',
                categorySlugs: categoryLinks.filter(c => c.postId === r.id).map(c => c.slug),
                translations: allTranslations.filter(t => t.postId === r.id),
              })),
              total: total.value,
              page: input.page,
              totalPages: Math.ceil(total.value / input.limit),
            };
          });
      }

      const conditions = buildConditions(true);
      const rows = await db.select().from(schema.blogPosts).where(conditions)
        .orderBy(desc(schema.blogPosts.createdAt)).limit(limit).offset(offset);
      const allTranslations = await db.select().from(schema.blogPostTranslations);
      const authors = await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user);
      const categoryLinks = await db.select({
        postId: schema.blogPostCategories.postId,
        slug: schema.blogCategories.slug,
      }).from(schema.blogPostCategories)
        .leftJoin(schema.blogCategories, eq(schema.blogPostCategories.categoryId, schema.blogCategories.id));
      const [total] = await db.select({ value: count() }).from(schema.blogPosts).where(conditions);
      return {
        items: rows.map(r => ({
          ...r,
          authorName: authors.find(a => a.id === r.authorId)?.name ?? '',
          categorySlugs: categoryLinks.filter(c => c.postId === r.id).map(c => c.slug),
          translations: allTranslations.filter(t => t.postId === r.id),
        })),
        total: total.value,
        page: input.page,
        totalPages: Math.ceil(total.value / input.limit),
      };
    },
  }),

  saveBlogPost: defineAction({
    input: savePostInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, publishedAt, categoryIds, ...data } = input;
      const parsedPublishedAt = publishedAt ? new Date(publishedAt) : undefined;
      if (parsedPublishedAt && Number.isNaN(parsedPublishedAt.getTime())) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Invalid publishedAt' });
      }

      // An explicit date wins; otherwise publish now on the first publication.
      const publishData = {
        ...data,
        authorId: ctx.locals.user!.id,
        ...(parsedPublishedAt
          ? { publishedAt: parsedPublishedAt }
          : data.isPublished && !id ? { publishedAt: new Date() } : {}),
      };

      return db.transaction(async (tx) => {
        let postId: string;

        if (id) {
          // If transitioning to published, set publishedAt
          const existing = await tx.select().from(schema.blogPosts).where(eq(schema.blogPosts.id, id));
          if (existing.length && !existing[0].isPublished && data.isPublished && !parsedPublishedAt) {
            Object.assign(publishData, { publishedAt: new Date() });
          }
          await tx.update(schema.blogPosts).set({ ...publishData, updatedAt: new Date() }).where(eq(schema.blogPosts.id, id));
          postId = id;
          await tx.delete(schema.blogPostTranslations).where(eq(schema.blogPostTranslations.postId, id));
        } else {
          const [row] = await tx.insert(schema.blogPosts).values(publishData).returning({ id: schema.blogPosts.id });
          postId = row.id;
        }

        if (translations.length > 0) {
          await tx.insert(schema.blogPostTranslations).values(
            translations.map(t => ({ ...t, postId }))
          );
        }

        await tx.delete(schema.blogPostCategories)
          .where(eq(schema.blogPostCategories.postId, postId));
        if (categoryIds.length > 0) {
          await tx.insert(schema.blogPostCategories).values(
            categoryIds.map((categoryId) => ({ postId, categoryId })),
          );
        }

        return { id: postId };
      });
    },
  }),

  deleteBlogPost: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.blogPosts).where(eq(schema.blogPosts.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // PUBLIC BLOG
  // -------------------------------------------------
  getPublicBlogPosts: defineAction({
    input: z.object({ locale: localeField, ...paginationInput, categorySlug: z.string().optional() }),
    handler: async (input) => {
      return blogLoaders.listPublishedPosts({
        locale: input.locale,
        page: input.page,
        limit: input.limit,
        categorySlug: input.categorySlug,
      });
    },
  }),

  getPublicBlogPost: defineAction({
    input: z.object({ slug: z.string(), locale: localeField }),
    handler: async (input) => {
      const post = await blogLoaders.getPublishedPostBySlug(input.slug, input.locale);
      if (!post) throw new ActionError({ code: 'NOT_FOUND', message: 'Post not found' });
      return post;
    },
  }),

  listPublicBlogCategories: defineAction({
    input: z.object({ locale: localeField }),
    handler: async (input) => blogLoaders.listCategories(input.locale),
  }),

  // -------------------------------------------------
  // BLOG CATEGORIES (admin)
  // -------------------------------------------------
  listBlogCategories: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await db.select().from(schema.blogCategories).orderBy(asc(schema.blogCategories.sortOrder));
      const translations = await db.select().from(schema.blogCategoryTranslations);
      return rows.map((row) => ({
        ...row,
        translations: translations.filter((translation) => translation.categoryId === row.id),
      }));
    },
  }),

  saveBlogCategory: defineAction({
    input: saveCategoryInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;
      return db.transaction(async (tx) => {
        let categoryId: string;
        if (id) {
          await tx.update(schema.blogCategories)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(schema.blogCategories.id, id));
          categoryId = id;
          await tx.delete(schema.blogCategoryTranslations)
            .where(eq(schema.blogCategoryTranslations.categoryId, id));
        } else {
          const [row] = await tx.insert(schema.blogCategories).values(data)
            .returning({ id: schema.blogCategories.id });
          categoryId = row.id;
        }
        if (translations.length > 0) {
          await tx.insert(schema.blogCategoryTranslations).values(
            translations.map((translation) => ({ ...translation, categoryId })),
          );
        }
        return { id: categoryId };
      });
    },
  }),

  deleteBlogCategory: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.blogCategories).where(eq(schema.blogCategories.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // COMMENTS
  // -------------------------------------------------
  listComments: defineAction({
    input: z.object({
      ...paginationInput,
      status: z.enum(MODERATION_STATES).optional(),
      search: z.string().optional(),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);

      const statusCond = input.status
        ? eq(schema.comments.moderationState, input.status)
        : undefined;

      const searchCond = input.search
        ? or(
            ilike(schema.comments.authorName, `%${input.search}%`),
            ilike(schema.comments.authorEmail, `%${input.search}%`),
            ilike(schema.comments.content, `%${input.search}%`),
          )
        : undefined;

      const conditions = statusCond && searchCond ? and(statusCond, searchCond) : statusCond ?? searchCond;

      const rows = await db.select({
        id: schema.comments.id,
        postId: schema.comments.postId,
        authorName: schema.comments.authorName,
        authorEmail: schema.comments.authorEmail,
        content: schema.comments.content,
        moderationState: schema.comments.moderationState,
        createdAt: schema.comments.createdAt,
        postSlug: schema.blogPosts.slug,
      })
        .from(schema.comments)
        .leftJoin(schema.blogPosts, eq(schema.comments.postId, schema.blogPosts.id))
        .where(conditions)
        .orderBy(desc(schema.comments.createdAt))
        .limit(limit)
        .offset(offset);

      const [total] = await db.select({ value: count() }).from(schema.comments).where(conditions);
      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  approveComment: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [current] = await db.select({ moderationState: schema.comments.moderationState })
        .from(schema.comments)
        .where(eq(schema.comments.id, input.id))
        .limit(1);
      if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Comment not found' });
      moderation.assertTransition(current.moderationState, 'approved', { role: ctx.locals.user?.role });
      await db.update(schema.comments)
        .set({ moderationState: 'approved' })
        .where(and(eq(schema.comments.id, input.id), eq(schema.comments.moderationState, current.moderationState)));
      return { success: true };
    },
  }),

  rejectComment: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [current] = await db.select({ moderationState: schema.comments.moderationState })
        .from(schema.comments)
        .where(eq(schema.comments.id, input.id))
        .limit(1);
      if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Comment not found' });
      moderation.assertTransition(current.moderationState, 'rejected', { role: ctx.locals.user?.role });
      await db.update(schema.comments)
        .set({ moderationState: 'rejected' })
        .where(and(eq(schema.comments.id, input.id), eq(schema.comments.moderationState, current.moderationState)));
      return { success: true };
    },
  }),

  deleteComment: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.comments).where(eq(schema.comments.id, input.id));
      return { success: true };
    },
  }),

  submitComment: defineAction({
    input: submitCommentInput,
    handler: async (input) => {
      if (intake.isHoneypot(input._honey)) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Bot detected' });
      }
      const [post] = await db.select({ id: schema.blogPosts.id })
        .from(schema.blogPosts)
        .where(and(
          eq(schema.blogPosts.id, input.postId),
          eq(schema.blogPosts.isPublished, true),
        ));
      if (!post) throw new ActionError({ code: 'NOT_FOUND', message: 'Post not found' });

      const [comment] = await db.insert(schema.comments).values({
        postId: input.postId,
        authorName: input.authorName.trim(),
        authorEmail: input.authorEmail.trim(),
        content: input.content.trim(),
      }).returning({ id: schema.comments.id });

      return { id: comment.id, status: 'pending' as const };
    },
  }),

  // -------------------------------------------------
};

