import { and, count, desc, eq } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { averageFrom100 } from '@/modules/reviews/domain';
import {
  postReviewHelpfulVotes,
  postReviews,
  serviceReviewHelpfulVotes,
  serviceReviews,
  user,
} from '@/modules/reviews/schema';
import { tablesFor, type ReviewTargetType } from '@/modules/reviews/targets';

type Database = typeof defaultDb;

function paginateRows<T>(rows: readonly T[], page: number, limit: number) {
  const offset = (page - 1) * limit;
  return {
    items: rows.slice(offset, offset + limit),
    total: rows.length,
    page,
    totalPages: Math.ceil(rows.length / limit),
  };
}

export function createReviewsLoaders(database: Database = defaultDb) {
  return {
    async listApprovedReviews(targetType: ReviewTargetType, targetSlug: string) {
      const { target, reviews, votes, slug, ref } = tablesFor(targetType);
      const rows = await database
        .select({
          id: reviews.id,
          rating: reviews.rating,
          body: reviews.body,
          createdAt: reviews.createdAt,
          authorName: user.name,
        })
        .from(reviews)
        .innerJoin(target, eq(ref, target.id))
        .innerJoin(user, eq(reviews.authorId, user.id))
        .where(and(eq(slug, targetSlug), eq(reviews.moderationState, 'approved')))
        .orderBy(desc(reviews.createdAt));

      const voteCounts = await database
        .select({ reviewId: votes.reviewId, value: count() })
        .from(votes)
        .groupBy(votes.reviewId);

      return rows.map((row) => ({
        ...row,
        helpfulCount: voteCounts.find((vote) => vote.reviewId === row.id)?.value ?? 0,
      }));
    },

    async getReviewStats(targetType: ReviewTargetType, targetSlug: string) {
      const { target, slug } = tablesFor(targetType);
      const [row] = await database
        .select({
          average100: target.ratingAverage100,
          count: target.ratingCount,
        })
        .from(target)
        .where(eq(slug, targetSlug));
      return row ?? { average100: 0, count: 0 };
    },

    async listPendingReviews() {
      const postRows = await database
        .select({
          id: postReviews.id,
          targetType: postReviews.postId,
          rating: postReviews.rating,
          body: postReviews.body,
          state: postReviews.moderationState,
          createdAt: postReviews.createdAt,
        })
        .from(postReviews)
        .where(eq(postReviews.moderationState, 'pending'));
      const serviceRows = await database
        .select({
          id: serviceReviews.id,
          targetType: serviceReviews.serviceId,
          rating: serviceReviews.rating,
          body: serviceReviews.body,
          state: serviceReviews.moderationState,
          createdAt: serviceReviews.createdAt,
        })
        .from(serviceReviews)
        .where(eq(serviceReviews.moderationState, 'pending'));
      return [
        ...postRows.map((row) => ({ ...row, kind: 'post' as const })),
        ...serviceRows.map((row) => ({ ...row, kind: 'service' as const })),
      ];
    },

    async listHelpfulVotes() {
      const postVotes = await database
        .select({ reviewId: postReviewHelpfulVotes.reviewId, userId: postReviewHelpfulVotes.userId, userName: user.name })
        .from(postReviewHelpfulVotes)
        .innerJoin(user, eq(postReviewHelpfulVotes.userId, user.id));
      const serviceVotes = await database
        .select({ reviewId: serviceReviewHelpfulVotes.reviewId, userId: serviceReviewHelpfulVotes.userId, userName: user.name })
        .from(serviceReviewHelpfulVotes)
        .innerJoin(user, eq(serviceReviewHelpfulVotes.userId, user.id));
      return [
        ...postVotes.map((vote) => ({ ...vote, kind: 'post' as const })),
        ...serviceVotes.map((vote) => ({ ...vote, kind: 'service' as const })),
      ];
    },

    /**
     * Liste d'administration des avis en attente. Les deux cibles (article et
     * prestation) sont réunies puis triées et paginées par le domaine.
     */
    async listAdminPendingReviews(options: { page?: number; limit?: number; search?: string } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const postRows = await database
        .select({
          id: postReviews.id,
          targetId: postReviews.postId,
          rating: postReviews.rating,
          body: postReviews.body,
          state: postReviews.moderationState,
          createdAt: postReviews.createdAt,
        })
        .from(postReviews)
        .where(eq(postReviews.moderationState, 'pending'));
      const serviceRows = await database
        .select({
          id: serviceReviews.id,
          targetId: serviceReviews.serviceId,
          rating: serviceReviews.rating,
          body: serviceReviews.body,
          state: serviceReviews.moderationState,
          createdAt: serviceReviews.createdAt,
        })
        .from(serviceReviews)
        .where(eq(serviceReviews.moderationState, 'pending'));
      const query = options.search?.trim().toLowerCase() ?? '';
      const rows = [
        ...postRows.map((row) => ({ ...row, kind: 'post' as const })),
        ...serviceRows.map((row) => ({ ...row, kind: 'service' as const })),
      ]
        .filter((row) => !query || row.body?.toLowerCase().includes(query) || row.kind.includes(query))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return paginateRows(rows, page, limit);
    },

    /** Liste d'administration des votes utiles, avec le même contrat de page. */
    async listAdminHelpfulVotes(options: { page?: number; limit?: number; search?: string } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const postVotes = await database
        .select({
          reviewId: postReviewHelpfulVotes.reviewId,
          userId: postReviewHelpfulVotes.userId,
          userName: user.name,
        })
        .from(postReviewHelpfulVotes)
        .innerJoin(user, eq(postReviewHelpfulVotes.userId, user.id));
      const serviceVotes = await database
        .select({
          reviewId: serviceReviewHelpfulVotes.reviewId,
          userId: serviceReviewHelpfulVotes.userId,
          userName: user.name,
        })
        .from(serviceReviewHelpfulVotes)
        .innerJoin(user, eq(serviceReviewHelpfulVotes.userId, user.id));
      const query = options.search?.trim().toLowerCase() ?? '';
      const rows = [
        ...postVotes.map((vote) => ({ ...vote, kind: 'post' as const })),
        ...serviceVotes.map((vote) => ({ ...vote, kind: 'service' as const })),
      ].filter((vote) => !query
        || vote.userName?.toLowerCase().includes(query)
        || vote.reviewId.includes(query)
        || vote.kind.includes(query));
      return paginateRows(rows, page, limit);
    },

    async recomputeAggregate(targetType: ReviewTargetType, targetId: string) {
      const { target, reviews, ref } = tablesFor(targetType);
      const rows = await database
        .select({ rating: reviews.rating })
        .from(reviews)
        .where(and(
          eq(ref, targetId),
          eq(reviews.moderationState, 'approved'),
        ));
      const aggregate = averageFrom100(rows.map((row) => row.rating * 100));
      await database
        .update(target)
        .set({ ratingAverage100: aggregate.average100, ratingCount: aggregate.count })
        .where(eq(target.id, targetId));
      return aggregate;
    },
  };
}

export const reviewsLoaders = createReviewsLoaders();
