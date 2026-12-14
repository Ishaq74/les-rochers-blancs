import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { db } from '@/db';
import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import * as schema from '@/db/schema';
import { adminGuard, escapeLikePattern, localeField, paginate, paginationInput, uuidField } from '@/core/action-contract';
import { assertModerationTransition } from '@/core/moderation';
import { createBlogLoaders } from '@/modules/blog/loaders';
import { editCommentInput, saveCategoryInput, savePostInput, submitCommentInput, toggleBlogReactionInput } from '@/modules/blog/validation';
import { intake } from '@/core/intake-policy';

type Database = typeof db;
type PostConditions = ReturnType<typeof and>;

async function adminPostPage(database: Database, conditions: PostConditions | undefined, page: number, limit: number) {
  const { offset } = paginate(page, limit);
  const rows = await database.select().from(schema.blogPosts).where(conditions)
    .orderBy(desc(schema.blogPosts.createdAt)).limit(limit).offset(offset);
  const [translations, authors, categoryLinks, totals] = await Promise.all([
    database.select().from(schema.blogPostTranslations),
    database.select({ id: schema.user.id, name: schema.user.name }).from(schema.user),
    database.select({ postId: schema.blogPostCategories.postId, slug: schema.blogCategories.slug })
      .from(schema.blogPostCategories)
      .leftJoin(schema.blogCategories, eq(schema.blogPostCategories.categoryId, schema.blogCategories.id)),
    database.select({ value: count() }).from(schema.blogPosts).where(conditions),
  ]);
  const total = totals[0]?.value ?? 0;
  return {
    items: rows.map((row) => ({
      ...row,
      authorName: authors.find((author) => author.id === row.authorId)?.name ?? '',
      categorySlugs: categoryLinks.filter((link) => link.postId === row.id).map((link) => link.slug),
      translations: translations.filter((translation) => translation.postId === row.id),
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

async function moderateComment(database: Database, id: string, next: 'approved' | 'rejected', role: string | undefined | null) {
  const [current] = await database.select({ moderationState: schema.comments.moderationState })
    .from(schema.comments)
    .where(eq(schema.comments.id, id))
    .limit(1);
  if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Comment not found' });
  assertModerationTransition(current.moderationState, next, { role });
  await database.update(schema.comments)
    .set({ moderationState: next })
    .where(and(eq(schema.comments.id, id), eq(schema.comments.moderationState, current.moderationState)));
  return { success: true };
}
export function createBlogActions(database: Database = db) {
  const loaders = createBlogLoaders(database);
  const actions = {

  // BLOG POSTS
  // -------------------------------------------------
  listBlogPosts: defineAction({
    input: z.object({ ...paginationInput, publishedOnly: z.boolean().default(false), search: z.string().optional(), categoryId: uuidField.optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const escapedSearch = input.search ? escapeLikePattern(input.search.trim()) : undefined;
      const publishedCond = input.publishedOnly ? eq(schema.blogPosts.isPublished, true) : undefined;
      let conditions = publishedCond;

      if (escapedSearch) {
        const matches = await database.select({ postId: schema.blogPostTranslations.postId })
          .from(schema.blogPostTranslations)
          .where(ilike(schema.blogPostTranslations.title, `%${escapedSearch}%`));
        const slugMatch = ilike(schema.blogPosts.slug, `%${escapedSearch}%`);
        conditions = and(
          publishedCond,
          matches.length > 0
            ? or(slugMatch, inArray(schema.blogPosts.id, matches.map((row) => row.postId)))
            : slugMatch,
        );
      }

      if (input.categoryId) {
        const links = await database.select({ postId: schema.blogPostCategories.postId })
          .from(schema.blogPostCategories)
          .where(eq(schema.blogPostCategories.categoryId, input.categoryId));
        if (links.length === 0) {
          return { items: [], total: 0, page: input.page, totalPages: 0 };
        }
        conditions = and(conditions, inArray(schema.blogPosts.id, links.map((link) => link.postId)));
      }

      return adminPostPage(database, conditions, input.page, input.limit);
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

      // Validation métier : chaque identifiant envoyé doit désigner une catégorie
      // existante, sinon on échoue avant toute écriture plutôt que de le ignorer.
      if (categoryIds.length > 0) {
        const known = await database.select({ id: schema.blogCategories.id })
          .from(schema.blogCategories)
          .where(inArray(schema.blogCategories.id, categoryIds));
        const knownIds = new Set(known.map((row) => row.id));
        const unknownIds = categoryIds.filter((categoryId) => !knownIds.has(categoryId));
        if (unknownIds.length > 0) {
          throw new ActionError({
            code: 'BAD_REQUEST',
            message: `Unknown category id: ${unknownIds.join(', ')}`,
          });
        }
      }

      // An explicit date wins; otherwise publish now on the first publication.
      const publishData = {
        ...data,
        authorId: ctx.locals.user!.id,
        ...(parsedPublishedAt
          ? { publishedAt: parsedPublishedAt }
          : data.isPublished && !id ? { publishedAt: new Date() } : {}),
      };

      return database.transaction(async (tx) => {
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
      await database.delete(schema.blogPosts).where(eq(schema.blogPosts.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // PUBLIC BLOG
  // -------------------------------------------------
  getPublicBlogPosts: defineAction({
    input: z.object({ locale: localeField, ...paginationInput, categorySlug: z.string().optional() }),
    handler: async (input) => {
      return loaders.listPublishedPosts({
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
      const post = await loaders.getPublishedPostBySlug(input.slug, input.locale);
      if (!post) throw new ActionError({ code: 'NOT_FOUND', message: 'Post not found' });
      return post;
    },
  }),

  listPublicBlogCategories: defineAction({
    input: z.object({ locale: localeField }),
    handler: async (input) => loaders.listCategories(input.locale),
  }),

  // -------------------------------------------------
  // BLOG CATEGORIES (admin)
  // -------------------------------------------------
  listBlogCategories: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await database.select().from(schema.blogCategories).orderBy(asc(schema.blogCategories.sortOrder));
      const translations = await database.select().from(schema.blogCategoryTranslations);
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
      return database.transaction(async (tx) => {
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
      await database.delete(schema.blogCategories).where(eq(schema.blogCategories.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // COMMENTS
  // -------------------------------------------------
  approveComment: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderateComment(database, input.id, 'approved', ctx.locals.user?.role);
    },
  }),

  rejectComment: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderateComment(database, input.id, 'rejected', ctx.locals.user?.role);
    },
  }),
  deleteComment: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await database.delete(schema.comments).where(eq(schema.comments.id, input.id));
      return { success: true };
    },
  }),

  submitComment: defineAction({
    accept: 'form',
    input: submitCommentInput,
    handler: async (input, ctx) => {
      // Un Guest est uniquement un visiteur : la soumission exige un Account.
      if (!ctx.locals.user) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required to comment' });
      }
      if (intake.isHoneypot(input._honey)) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Bot detected' });
      }
      const [post] = await database.select({ id: schema.blogPosts.id })
        .from(schema.blogPosts)
        .where(and(
          eq(schema.blogPosts.id, input.postId),
          eq(schema.blogPosts.isPublished, true),
        ));
      if (!post) throw new ActionError({ code: 'NOT_FOUND', message: 'Post not found' });

      const [comment] = await database.insert(schema.comments).values({
        postId: input.postId,
        authorId: ctx.locals.user.id,
        authorName: ctx.locals.user.name.trim(),
        authorEmail: ctx.locals.user.email.trim(),
        content: input.content.trim(),
      }).returning({ id: schema.comments.id });

      return { id: comment.id, status: 'pending' as const };
    },
  }),

  editComment: defineAction({
    accept: 'json',
    input: editCommentInput,
    handler: async (input, ctx) => {
      if (!ctx.locals.user) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required to edit a comment' });
      }
      const [current] = await database.select({ authorId: schema.comments.authorId })
        .from(schema.comments)
        .where(eq(schema.comments.id, input.id))
        .limit(1);
      if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Comment not found' });
      // Le lien d'auteur est la seule autorité : le nom affiché peut être ancien.
      if (current.authorId !== ctx.locals.user.id) {
        throw new ActionError({ code: 'FORBIDDEN', message: 'You can only edit your own comment' });
      }

      // Toute édition modifie le texte modéré : elle repasse par la file,
      // y compris depuis un état approuvé ou rejeté (ADR 0009).
      await database.update(schema.comments)
        .set({ content: input.content.trim(), moderationState: 'pending' })
        .where(and(
          eq(schema.comments.id, input.id),
          eq(schema.comments.authorId, ctx.locals.user.id),
        ));
      return { id: input.id, status: 'pending' as const };
    },
  }),

  toggleBlogReaction: defineAction({
    accept: 'json',
    input: toggleBlogReactionInput,
    handler: async (input, ctx) => {
      const user = ctx.locals.user;
      if (!user) throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required' });

      return database.transaction(async (tx) => {
        const [post] = await tx.select({ id: schema.blogPosts.id })
          .from(schema.blogPosts)
          .where(and(
            eq(schema.blogPosts.id, input.postId),
            eq(schema.blogPosts.isPublished, true),
          ))
          .limit(1);
        if (!post) throw new ActionError({ code: 'NOT_FOUND', message: 'Post not found' });

        const [existing] = await tx.select({ reactionType: schema.postReactions.reactionType })
          .from(schema.postReactions)
          .where(and(
            eq(schema.postReactions.postId, input.postId),
            eq(schema.postReactions.userId, user.id),
          ))
          .limit(1);

        const key = and(
          eq(schema.postReactions.postId, input.postId),
          eq(schema.postReactions.userId, user.id),
        );
        // Un seul type par visiteur : mêmes type => retrait, sinon remplacement.
        if (existing?.reactionType === input.reactionType) {
          await tx.delete(schema.postReactions).where(key);
        } else {
          if (existing) await tx.delete(schema.postReactions).where(key);
          await tx.insert(schema.postReactions).values({
            postId: input.postId,
            userId: user.id,
            reactionType: input.reactionType,
          });
        }

        const [{ value }] = await tx.select({ value: count() })
          .from(schema.postReactions)
          .where(and(
            eq(schema.postReactions.postId, input.postId),
            eq(schema.postReactions.reactionType, input.reactionType),
          ));

        return {
          active: existing?.reactionType !== input.reactionType,
          count: value,
        };
      });
    },
  }),

  // -------------------------------------------------
  };

  return actions;
}

export const blogActions = createBlogActions();

