import { and, asc, avg, count, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import * as schema from '@/db/schema';
import { escapeLikePattern, paginate, pickTranslation } from '@/core/localized-read';
import { freshnessFor } from '@/core/freshness';
import { readPublic } from '@/core/public-read';
import {
  blogCategories,
  blogCategoryTranslations,
  blogPostCategories,
  blogPostTranslations,
  blogPosts,
  comments,
  postReactions,
  user,
} from '@/modules/blog/schema';

type Database = typeof defaultDb;

export function createBlogLoaders(database: Database = defaultDb) {
  // Production shares the policy invalidated by admin actions; injected test
  // databases get their own policy so two fixtures never share cached rows.
  const cache = freshnessFor(database, defaultDb);

  // Seule la moyenne des avis approuvés est publique ; le state de modération
  // reste porté par le seam de lecture, jamais par les composants.
  const ratingStatsForPosts = async () => {
    const rows = await database
      .select({
        postId: schema.postReviews.postId,
        average: avg(schema.postReviews.rating),
        count: count(),
      })
      .from(schema.postReviews)
      .where(eq(schema.postReviews.moderationState, 'approved'))
      .groupBy(schema.postReviews.postId);
    return new Map(rows.map((row) => [row.postId, row]));
  };

  const categoriesForPost = async (postId: string, locale: string) => {
    const links = await database
      .select({ categoryId: blogPostCategories.categoryId })
      .from(blogPostCategories)
      .where(eq(blogPostCategories.postId, postId));
    if (links.length === 0) return [];
    const ids = links.map((link) => link.categoryId);
    const rows = await database
      .select()
      .from(blogCategories)
      .where(inArray(blogCategories.id, ids));
    const translations = await database
      .select()
      .from(blogCategoryTranslations)
      .where(inArray(blogCategoryTranslations.categoryId, ids));
    return rows.map((row) => ({
      slug: row.slug,
      name: pickTranslation(
        translations.filter((item) => item.categoryId === row.id),
        locale,
      )?.name ?? row.slug,
    }));
  };

  return {
    async listPublishedPosts(options: {
      locale: string;
      page?: number;
      limit?: number;
      search?: string;
      categorySlug?: string;
    }) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      // Chaque combinaison de filtres publics possède sa propre entrée : une
      // recherche ou une catégorie ne peut pas servir une autre requête.
      const key = `posts:${options.locale}:${page}:${limit}:${options.search ?? ''}:${options.categorySlug ?? ''}`;
      return cache.read('cms', key, async () => {
        const published = eq(blogPosts.isPublished, true);
        let categoryCondition: SQL | undefined;

        if (options.categorySlug) {
          const [category] = await database
            .select({ id: blogCategories.id })
            .from(blogCategories)
            .where(and(
              eq(blogCategories.slug, options.categorySlug),
              eq(blogCategories.isActive, true),
            ));
          if (!category) return { items: [], total: 0, page, totalPages: 0 };
          const links = await database
            .select({ postId: blogPostCategories.postId })
            .from(blogPostCategories)
            .where(eq(blogPostCategories.categoryId, category.id));
          if (links.length === 0) return { items: [], total: 0, page, totalPages: 0 };
          categoryCondition = inArray(blogPosts.id, links.map((link) => link.postId));
        }

        // Adaptateur SQL : la recherche littérale échappée est exécutée ici,
        // à l'intérieur du seam de lecture publique.
        const loadRows = async (query: string) => {
          const escaped = query ? escapeLikePattern(query) : undefined;
          let condition = published;

          if (escaped) {
            const matches = await database
              .select({ postId: blogPostTranslations.postId })
              .from(blogPostTranslations)
              .where(ilike(blogPostTranslations.title, `%${escaped}%`));
            condition = and(
              published,
              matches.length > 0
                ? or(
                    ilike(blogPosts.slug, `%${escaped}%`),
                    inArray(blogPosts.id, matches.map((row) => row.postId)),
                  )
                : ilike(blogPosts.slug, `%${escaped}%`),
            );
          }

          if (categoryCondition) condition = and(condition, categoryCondition);

          return database
            .select({
              post: blogPosts,
              authorId: user.id,
              authorName: user.name,
              authorImage: user.image,
            })
            .from(blogPosts)
            .leftJoin(user, eq(blogPosts.authorId, user.id))
            .where(condition)
            .orderBy(desc(blogPosts.publishedAt));
        };

        const translations = await database.select().from(blogPostTranslations);
        const links = await database
          .select({ postId: blogPostCategories.postId, categoryId: blogPostCategories.categoryId })
          .from(blogPostCategories);
        const categoryRows = await database.select().from(blogCategories);
        const categoryTranslations = await database.select().from(blogCategoryTranslations);
        const commentCounts = await database
          .select({ postId: comments.postId, value: count() })
          .from(comments)
          .where(eq(comments.moderationState, 'approved'))
          .groupBy(comments.postId);
        const ratingByPost = await ratingStatsForPosts();

        // Recherche SQL préfiltrée par l'adaptateur : aucun filtre en mémoire.
        return readPublic({
          loadRows,
          locale: options.locale,
          page,
          limit,
          search: options.search,
          toLocalized: (row, locale) => {
            const postId = row.post.id;
            const ratingRow = ratingByPost.get(postId);
            const translation = pickTranslation(
              translations.filter((item) => item.postId === postId),
              locale,
            );
            const categories = links
              .filter((link) => link.postId === postId)
              .map((link) => {
                const category = categoryRows.find((item) => item.id === link.categoryId);
                if (!category) return null;
                const categoryTranslation = pickTranslation(
                  categoryTranslations.filter((item) => item.categoryId === category.id),
                  locale,
                );
                return { slug: category.slug, name: categoryTranslation?.name ?? category.slug };
              })
              .filter((item): item is { slug: string; name: string } => item !== null);
            return {
              ...row.post,
              title: translation?.title ?? '',
              excerpt: translation?.excerpt ?? '',
              content: translation?.content ?? '',
              categories,
              commentsCount: commentCounts.find((item) => item.postId === postId)?.value ?? 0,
              author: row.authorId
                ? { id: row.authorId, name: row.authorName, image: row.authorImage }
                : null,
              rating: ratingRow?.average == null
                ? null
                : Math.round(Number(ratingRow.average) * 10) / 10,
              reviewCount: Number(ratingRow?.count ?? 0),
            };
          },
        });
      });
    },

    async getPublishedPostBySlug(slug: string, locale: string) {
      const [row] = await database
        .select({
          post: blogPosts,
          authorId: user.id,
          authorName: user.name,
          authorImage: user.image,
        })
        .from(blogPosts)
        .leftJoin(user, eq(blogPosts.authorId, user.id))
        .where(and(eq(blogPosts.slug, slug), eq(blogPosts.isPublished, true)));
      if (!row) return null;

      const post = row.post;

      await database
        .update(blogPosts)
        .set({ viewsCount: sql`${blogPosts.viewsCount} + 1` })
        .where(eq(blogPosts.id, post.id));

      const translations = await database
        .select()
        .from(blogPostTranslations)
        .where(eq(blogPostTranslations.postId, post.id));
      const translation = pickTranslation(translations, locale);
      const ratingRow = (await ratingStatsForPosts()).get(post.id);
      return {
        ...post,
        title: translation?.title ?? '',
        excerpt: translation?.excerpt ?? '',
        content: translation?.content ?? '',
        metaTitle: translation?.metaTitle ?? translation?.title ?? '',
        metaDescription: translation?.metaDescription ?? translation?.excerpt ?? '',
        categories: await categoriesForPost(post.id, locale),
        author: row.authorId
          ? { id: row.authorId, name: row.authorName, image: row.authorImage }
          : null,
        rating: ratingRow?.average == null
          ? null
          : Math.round(Number(ratingRow.average) * 10) / 10,
        reviewCount: Number(ratingRow?.count ?? 0),
      };
    },

    async listCategories(locale: string) {
      return cache.read('cms', `categories:${locale}`, async () => {
        const rows = await database
          .select()
          .from(blogCategories)
          .where(eq(blogCategories.isActive, true))
          .orderBy(blogCategories.sortOrder);
        const translations = await database.select().from(blogCategoryTranslations);
        const links = await database
          .select({ categoryId: blogPostCategories.categoryId })
          .from(blogPostCategories)
          .innerJoin(blogPosts, eq(blogPostCategories.postId, blogPosts.id))
          .where(eq(blogPosts.isPublished, true));
        return rows.map((row) => {
          const translation = pickTranslation(
            translations.filter((item) => item.categoryId === row.id),
            locale,
          );
          return {
            ...row,
            name: translation?.name ?? '',
            description: translation?.description ?? '',
            postCount: links.filter((link) => link.categoryId === row.id).length,
          };
        });
      });
    },

    async listApprovedComments(postSlug: string, viewerId?: string) {
      const rows = await database
        .select({
          id: comments.id,
          authorId: comments.authorId,
          authorName: comments.authorName,
          content: comments.content,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .innerJoin(blogPosts, eq(comments.postId, blogPosts.id))
        .where(and(
          eq(blogPosts.slug, postSlug),
          eq(comments.moderationState, 'approved'),
        ))
        .orderBy(asc(comments.createdAt));
      // Le seam public porte la capacité d'édition : un visiteur anonyme ne
      // voit jamais de contrôle d'édition, même si l'auteur est authentifié.
      return rows.map(({ authorId, ...comment }) => ({
        ...comment,
        canEdit: Boolean(viewerId && authorId === viewerId),
      }));
    },

    async listAdminCategories() {
      const rows = await database
        .select()
        .from(schema.blogCategories)
        .orderBy(asc(schema.blogCategories.sortOrder));
      const translations = await database.select().from(schema.blogCategoryTranslations);
      return rows.map((row) => ({
        ...row,
        translations: translations.filter((item) => item.categoryId === row.id),
      }));
    },

    /**
     * Liste d'administration des articles : recherche, publication et
     * catégorie portées par l'URL ; pagination et total appartiennent au domaine.
     */
    async listAdminPosts(options: {
      page?: number;
      limit?: number;
      search?: string;
      publishedOnly?: boolean;
      categoryId?: string;
    } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const conditions: SQL[] = [];

      if (typeof options.publishedOnly === 'boolean') {
        conditions.push(eq(blogPosts.isPublished, options.publishedOnly));
      }

      if (options.categoryId) {
        const links = await database
          .select({ postId: blogPostCategories.postId })
          .from(blogPostCategories)
          .where(eq(blogPostCategories.categoryId, options.categoryId));
        conditions.push(inArray(blogPosts.id, links.map((link) => link.postId)));
      }

      if (query) {
        const matches = await database
          .select({ postId: blogPostTranslations.postId })
          .from(blogPostTranslations)
          .where(ilike(blogPostTranslations.title, `%${query}%`));
        const searchCondition = or(
          ilike(blogPosts.slug, `%${query}%`),
          inArray(blogPosts.id, matches.map((row) => row.postId)),
        );
        if (searchCondition) conditions.push(searchCondition);
      }

      const condition = conditions.length > 0 ? and(...conditions) : undefined;
      const rows = await database
        .select()
        .from(blogPosts)
        .where(condition)
        .orderBy(desc(blogPosts.publishedAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(blogPosts).where(condition);
      const translations = await database.select().from(blogPostTranslations);
      // Le seam d'administration expose les identifiants de catégories : l'éditeur
      // doit pouvoir cocher exactement les catégories déjà associées à l'article.
      const categoryLinks = await database
        .select({ postId: blogPostCategories.postId, categoryId: blogPostCategories.categoryId })
        .from(blogPostCategories);

      return {
        items: rows.map((row) => {
          const rowTranslations = translations.filter((item) => item.postId === row.id);
          return {
            ...row,
            title: pickTranslation(rowTranslations, 'fr')?.title ?? '',
            categoryIds: categoryLinks
              .filter((link) => link.postId === row.id)
              .map((link) => link.categoryId),
            translations: rowTranslations,
          };
        }),
        total: total?.value ?? 0,
        page,
        totalPages: Math.ceil((total?.value ?? 0) / limit),
      };
    },

    async pendingCommentCount() {
      const [row] = await database
        .select({ value: count() })
        .from(comments)
        .where(eq(comments.moderationState, 'pending'));
      return row.value;
    },

    /**
     * Liste d'administration des commentaires : statut, recherche et page
     * proviennent de l'URL, le tri et le total appartiennent au domaine.
     */
    async listAdminComments(options: {
      page?: number;
      search?: string;
      status?: string;
      limit?: number;
    } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const isStatus = (value: string): value is 'pending' | 'approved' | 'rejected' =>
        value === 'pending' || value === 'approved' || value === 'rejected';
      const conditions = [
        options.status && isStatus(options.status)
          ? eq(comments.moderationState, options.status)
          : undefined,
        query ? or(
          ilike(comments.authorName, `%${query}%`),
          ilike(comments.authorEmail, `%${query}%`),
          ilike(comments.content, `%${query}%`),
        ) : undefined,
      ].filter((condition): condition is NonNullable<typeof condition> => Boolean(condition));
      const condition = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await database
        .select({
          id: comments.id,
          postId: comments.postId,
          authorId: comments.authorId,
          authorName: comments.authorName,
          authorEmail: comments.authorEmail,
          content: comments.content,
          moderationState: comments.moderationState,
          createdAt: comments.createdAt,
          postSlug: blogPosts.slug,
        })
        .from(comments)
        .leftJoin(blogPosts, eq(comments.postId, blogPosts.id))
        .where(condition)
        .orderBy(desc(comments.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(comments).where(condition);
      return {
        items,
        total: total.value,
        page,
        totalPages: Math.ceil(total.value / limit),
      };
    },

    async getViewerReaction(postId: string, userId: string | undefined) {
      if (!userId) return null;
      const [row] = await database
        .select({ reactionType: postReactions.reactionType })
        .from(postReactions)
        .where(and(
          eq(postReactions.postId, postId),
          eq(postReactions.userId, userId),
        ))
        .limit(1);
      return row?.reactionType ?? null;
    },

    async listReactionCounts(postId: string) {
      const rows = await database
        .select({ reactionType: postReactions.reactionType, value: count() })
        .from(postReactions)
        .where(eq(postReactions.postId, postId))
        .groupBy(postReactions.reactionType);
      return Object.fromEntries(rows.map((row) => [row.reactionType, Number(row.value)])) as Record<string, number>;
    },
  };
}

export const blogLoaders = createBlogLoaders();
