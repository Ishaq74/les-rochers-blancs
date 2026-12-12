import { defineAction, ActionError } from 'astro:actions';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard } from '@/core/action-contract';
import { intake } from '@/core/intake-policy';
import { assertModerationTransition } from '@/core/moderation';
import { canSubmitReview, validateRating } from '@/modules/reviews/domain';
import { reviewsLoaders } from '@/modules/reviews/loaders';
import { blogPosts, services } from '@/modules/reviews/schema';
import { tablesFor, type ReviewTarget } from '@/modules/reviews/targets';
import {
  deleteHelpfulVoteInput,
  moderateReviewInput,
  submitReviewInput,
  voteHelpfulInput,
} from '@/modules/reviews/validation';

export const reviewsActions = {
  submitReview: defineAction({
    accept: 'form',
    input: submitReviewInput,
    handler: async (input, ctx) => {
      if (!canSubmitReview(ctx.locals.user)) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required to leave a review' });
      }
      if (intake.isHoneypot(input._honey)) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Bot detected' });
      }
      validateRating(input.rating);

      const { target, reviews, ref } = tablesFor(input.targetType);
      const visible = input.targetType === 'post'
        ? eq(blogPosts.isPublished, true)
        : eq(services.isActive, true);
      const [found] = await db.select({ id: target.id }).from(target)
        .where(and(eq(target.id, input.targetId), visible));
      if (!found) throw new ActionError({ code: 'NOT_FOUND', message: 'Target not found' });

      try {
        const [row] = await db.insert(reviews).values({
          [ref.name]: input.targetId,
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
    accept: 'json',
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

  deleteHelpfulVote: defineAction({
    input: deleteHelpfulVoteInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { votes } = tablesFor(input.targetType);
      await db.delete(votes).where(and(
        eq(votes.reviewId, input.reviewId),
        eq(votes.userId, input.userId),
      ));
      return { success: true };
    },
  }),

  approveReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderate({ id: input.id, target: { type: input.targetType, id: input.targetId } }, 'approved', ctx.locals.user?.role);
    },
  }),

  rejectReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderate({ id: input.id, target: { type: input.targetType, id: input.targetId } }, 'rejected', ctx.locals.user?.role);
    },
  }),
};

async function moderate(
  input: { id: string; target: ReviewTarget },
  next: 'approved' | 'rejected',
  role: string | undefined | null,
) {
  const { reviews } = tablesFor(input.target.type);
  const [current] = await db.select({ state: reviews.moderationState }).from(reviews)
    .where(eq(reviews.id, input.id));
  if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Review not found' });
  assertModerationTransition(current.state, next, { role });

  await db.update(reviews).set({ moderationState: next, updatedAt: new Date() })
    .where(eq(reviews.id, input.id));
  await reviewsLoaders.recomputeAggregate(input.target.type, input.target.id);
  return { success: true };
}
