import { and, count, eq } from 'drizzle-orm';
import type { db as defaultDb } from '@/db';
import { postReviewHelpfulVotes, postReviews } from '@/modules/reviews/schema';
import { tablesFor, type ReviewTargetType } from '@/modules/reviews/targets';

type Database = typeof defaultDb;

export type HelpfulVoteResult = { voted: boolean; helpfulCount: number };

function voteKey(reviewId: string, userId: string) {
  return and(
    eq(postReviewHelpfulVotes.reviewId, reviewId),
    eq(postReviewHelpfulVotes.userId, userId),
  );
}

async function helpfulCountFor(database: Database, reviewId: string): Promise<number> {
  const [row] = await database
    .select({ value: count() })
    .from(postReviewHelpfulVotes)
    .where(eq(postReviewHelpfulVotes.reviewId, reviewId));
  return row?.value ?? 0;
}

/** Un vote utile est unique par Review et par Account. */
export async function castHelpfulVoteFor(
  database: Database,
  reviewId: string,
  userId: string,
): Promise<HelpfulVoteResult> {
  await database.insert(postReviewHelpfulVotes)
    .values({ reviewId, userId })
    .onConflictDoNothing();
  return { voted: true, helpfulCount: await helpfulCountFor(database, reviewId) };
}

/** Le retrait est toujours limité au vote de l'Account authentifié. */
export async function withdrawHelpfulVoteFor(
  database: Database,
  reviewId: string,
  userId: string,
): Promise<HelpfulVoteResult> {
  await database.delete(postReviewHelpfulVotes).where(voteKey(reviewId, userId));
  return { voted: false, helpfulCount: await helpfulCountFor(database, reviewId) };
}

/** Une seule action publique : poser le vote s'il manque, le retirer s'il existe. */
export async function toggleHelpfulVoteFor(
  database: Database,
  reviewId: string,
  userId: string,
): Promise<HelpfulVoteResult> {
  const [existing] = await database
    .select({ reviewId: postReviewHelpfulVotes.reviewId })
    .from(postReviewHelpfulVotes)
    .where(voteKey(reviewId, userId));
  return existing
    ? withdrawHelpfulVoteFor(database, reviewId, userId)
    : castHelpfulVoteFor(database, reviewId, userId);
}

export async function recomputeAggregateFor(
  database: Database,
  targetType: ReviewTargetType,
  targetId: string,
): Promise<{ average100: number; count: number }> {
  const { target, reviews, ref } = tablesFor(targetType);
  const rows = await database
    .select({ rating: reviews.rating })
    .from(reviews)
    .where(and(eq(ref, targetId), eq(reviews.moderationState, 'approved')));
  const aggregate = averageFrom100(rows.map((row) => row.rating * 100));
  await database
    .update(target)
    .set({ ratingAverage100: aggregate.average100, ratingCount: aggregate.count })
    .where(eq(target.id, targetId));
  return aggregate;
}

/** Une Review supprimée emporte ses votes et sort de l'agrégat de son Post. */
export async function deleteReviewFor(
  database: Database,
  reviewId: string,
  targetId: string,
): Promise<{ success: true }> {
  const [current] = await database
    .select({ postId: postReviews.postId })
    .from(postReviews)
    .where(eq(postReviews.id, reviewId));
  if (!current || current.postId !== targetId) throw new Error('Review not found for target');
  await database.delete(postReviews)
    .where(and(eq(postReviews.id, reviewId), eq(postReviews.postId, targetId)));
  await recomputeAggregateFor(database, 'post', targetId);
  return { success: true };
}

export function validateRating(rating: number): number {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Rating must be an integer from 1 to 5');
  }
  return rating;
}

export function canSubmitReview(actor: { id: string } | null | undefined): boolean {
  return Boolean(actor?.id);
}

export function averageFrom100(values: number[]): { average100: number; count: number } {
  if (values.length === 0) return { average100: 0, count: 0 };
  const total = values.reduce((sum, value) => sum + value, 0);
  return { average100: Math.round(total / values.length), count: values.length };
}
