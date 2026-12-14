import { defineAction, ActionError } from 'astro:actions';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard } from '@/core/action-contract';
import { intake } from '@/core/intake-policy';
import { assertModerationTransition } from '@/core/moderation';
import {
  castHelpfulVoteFor,
  deleteReviewFor,
  toggleHelpfulVoteFor,
  withdrawHelpfulVoteFor,
} from './writes';
import { canSubmitReview, validateRating } from '@/modules/reviews/domain';
import { createReviewsLoaders } from '@/modules/reviews/loaders';
import { blogPosts } from '@/modules/reviews/schema';
import { tablesFor, type ReviewTarget } from '@/modules/reviews/targets';
import {
  deleteHelpfulVoteInput,
  moderateReviewInput,
  submitReviewInput,
  voteHelpfulInput,
} from '@/modules/reviews/validation';

const loaders = createReviewsLoaders(db);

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

      const { target, reviews } = tablesFor(input.targetType);
      const visible = eq(blogPosts.isPublished, true);
      const [found] = await db.select({ id: target.id }).from(target)
        .where(and(eq(target.id, input.targetId), visible));
      if (!found) throw new ActionError({ code: 'NOT_FOUND', message: 'Target not found' });

      try {
        const [row] = await db.insert(reviews).values({
          postId: input.targetId,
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
      return castHelpfulVoteFor(db, input.reviewId, ctx.locals.user!.id);
    },
  }),

  toggleHelpfulVote: defineAction({
    accept: 'json',
    input: voteHelpfulInput,
    handler: async (input, ctx) => {
      if (!canSubmitReview(ctx.locals.user)) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'An account is required' });
      }
      return toggleHelpfulVoteFor(db, input.reviewId, ctx.locals.user!.id);
    },
  }),

  deleteHelpfulVote: defineAction({
    input: deleteHelpfulVoteInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return withdrawHelpfulVoteFor(db, input.reviewId, input.userId);
    },
  }),

  approveReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderate({ id: input.id, target: { type: 'post', id: input.targetId } }, 'approved', ctx.locals.user?.role);
    },
  }),

  rejectReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return moderate({ id: input.id, target: { type: 'post', id: input.targetId } }, 'rejected', ctx.locals.user?.role);
    },
  }),

  deleteReview: defineAction({
    input: moderateReviewInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      try {
        return await deleteReviewFor(db, input.id, input.targetId);
      } catch (error) {
        if (error instanceof Error && /not found/i.test(error.message)) {
          throw new ActionError({ code: 'NOT_FOUND', message: 'Review not found' });
        }
        throw error;
      }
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
  await loaders.recomputeAggregate(input.target.type, input.target.id);
  return { success: true };
}
