import { defineAction, ActionError } from 'astro:actions';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard } from '@/core/action-contract';
import { intake } from '@/core/intake-policy';
import { moderation } from '@/core/moderation';
import { canSubmitReview, validateRating } from '@/modules/reviews/domain';
import { reviewsLoaders } from '@/modules/reviews/loaders';
import {
  blogPosts,
  postReviewHelpfulVotes,
  postReviews,
  serviceReviewHelpfulVotes,
  serviceReviews,
  services,
} from '@/modules/reviews/schema';
import { moderateReviewInput, submitReviewInput, voteHelpfulInput } from '@/modules/reviews/validation';

function tablesFor(targetType: 'post' | 'service') {
  return targetType === 'post'
    ? { target: blogPosts, reviews: postReviews, votes: postReviewHelpfulVotes, id: postReviews.postId }
    : { target: services, reviews: serviceReviews, votes: serviceReviewHelpfulVotes, id: serviceReviews.serviceId };
}

export const reviewsActions = {
  submitReview: defineAction({
    input: submitReviewInput,
    handler: async (input, ctx) => {
      if (!canSubmitReview(ctx.locals.user)) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required to leave a review' });
      }
      if (intake.isHoneypot(input._honey)) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Bot detected' });
      }
      validateRating(input.rating);

      const { target, reviews, id } = tablesFor(input.targetType);
      const visible = input.targetType === 'post'
        ? eq(blogPosts.isPublished, true)
        : eq(services.isActive, true);
      const [found] = await db.select({ id: target.id }).from(target)
        .where(and(eq(target.id, input.targetId), visible));
      if (!found) throw new ActionError({ code: 'NOT_FOUND', message: 'Target not found' });

      try {
        const [row] = await db.insert(reviews).values({
          [input.targetType === 'post' ? 'postId' : 'serviceId']: input.targetId,
          authorId: ctx.locals.user!.id,
          rating: input.rating,
          body: input.body?.trim() || null,
        }).returning({ id: reviews.id });
        return { id: row.id, status: 'pending' as const };
      } catch {
        throw new ActionError({ code: 'CONFLICT', message: 'You already reviewed this item' });
      }
    },
  }),

  voteHelpful: defineAction({
    input: voteHelpfulInput,
    handler: async (input, ctx) => {
      if (!canSubmitReview(ctx.locals.user)) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required' });
      }
      const { votes } = tablesFor(input.targetType);
      await db.insert(votes)
        .values({ reviewId: input.reviewId, userId: ctx.locals.user!.id })
        .onConflictDoNothing();
      return { success: true };
    },
  }),

  approveReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderate(input, 'approved', ctx.locals.user?.role);
    },
  }),

  rejectReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderate(input, 'rejected', ctx.locals.user?.role);
    },
  }),
};

async function moderate(
  input: { id: string; targetType: 'post' | 'service'; targetId: string },
  next: 'approved' | 'rejected',
  role: string | undefined | null,
) {
  const { reviews } = tablesFor(input.targetType);
  const [current] = await db.select({ state: reviews.moderationState }).from(reviews)
    .where(eq(reviews.id, input.id));
  if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Review not found' });
  moderation.assertTransition(current.state, next, { role });

  await db.update(reviews).set({ moderationState: next, updatedAt: new Date() })
    .where(eq(reviews.id, input.id));
  await reviewsLoaders.recomputeAggregate(input.targetType, input.targetId);
  return { success: true };
}
