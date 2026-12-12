import { z } from 'astro/zod';
import { uuidField } from '@/core/action-contract';

export const reviewTargetType = z.enum(['post', 'service']);

export const submitReviewInput = z.object({
  targetType: reviewTargetType,
  targetId: uuidField,
  rating: z.number().int().min(1).max(5),
  body: z.string().max(2000).optional(),
  _honey: z.string().max(0).nullish().transform((value) => value ?? ''),
});

export const voteHelpfulInput = z.object({
  targetType: reviewTargetType,
  reviewId: uuidField,
});

export const deleteHelpfulVoteInput = z.object({
  targetType: reviewTargetType,
  reviewId: uuidField,
  userId: uuidField,
});

export const moderateReviewInput = z.object({
  id: uuidField,
  targetType: reviewTargetType,
  targetId: uuidField,
});
