import { and, count, desc, eq } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { averageFrom100 } from '@/modules/reviews/domain';
import {
  blogPosts,
  postReviewHelpfulVotes,
  postReviews,
  serviceReviewHelpfulVotes,
  serviceReviews,
  services,
  user,
} from '@/modules/reviews/schema';

export type ReviewTargetType = 'post' | 'service';

type Database = typeof defaultDb;

function tablesFor(targetType: ReviewTargetType) {
  return targetType === 'post'
    ? { target: blogPosts, reviews: postReviews, votes: postReviewHelpfulVotes, slug: blogPosts.slug }
    : { target: services, reviews: serviceReviews, votes: serviceReviewHelpfulVotes, slug: services.slug };
}

export function createReviewsLoaders(database: Database = defaultDb) {
  return {
    async listApprovedReviews(targetType: ReviewTargetType, targetSlug: string) {
      const { target, reviews, votes, slug } = tablesFor(targetType);
      const rows = await database
        .select({
          id: reviews.id,
          rating: reviews.rating,
          body: reviews.body,
          createdAt: reviews.createdAt,
          authorName: user.name,
        })
        .from(reviews)
        .innerJoin(target, eq(reviews[targetType === 'post' ? 'postId' : 'serviceId'], target.id))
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

    async recomputeAggregate(targetType: ReviewTargetType, targetId: string) {
      const { target, reviews } = tablesFor(targetType);
      const rows = await database
        .select({ rating: reviews.rating })
        .from(reviews)
        .where(and(
          eq(reviews[targetType === 'post' ? 'postId' : 'serviceId'], targetId),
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
