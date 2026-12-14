import { z } from 'astro/zod';
import { uuidField } from '@/core/action-contract';

export const reviewTargetType = z.enum(['post']);

export const submitReviewInput = z.object({
  targetType: reviewTargetType,
  targetId: uuidField,
  rating: z.number().int().min(1).max(5),
  body: z.string().max(2000).optional(),
  _honey: z.string().max(0).nullish().transform((value) => value ?? ''),
});

// Reviews are post-only: the target type is fixed by the module, not accepted
// from the client. Extra keys in a payload are stripped by Zod.
export const voteHelpfulInput = z.object({
  reviewId: uuidField,
});

export const deleteHelpfulVoteInput = z.object({
  reviewId: uuidField,
  userId: uuidField,
});

export const moderateReviewInput = z.object({
  id: uuidField,
  targetId: uuidField,
});
