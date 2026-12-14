/**
 * SQL writes of the reviews domain. The `domain/` directory keeps types and
 * rules only; every statement that changes state lives here in actions/ or in
 * loaders/ (see the aggregate recompute in `../loaders`).
 */

import { and, count, eq } from 'drizzle-orm';
import type { db as defaultDb } from '@/db';
import { createReviewsLoaders } from '@/modules/reviews/loaders';
import { postReviewHelpfulVotes, postReviews } from '@/modules/reviews/schema';
import type { HelpfulVoteResult } from '@/modules/reviews/domain';

type Database = typeof defaultDb;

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
  await createReviewsLoaders(database).recomputeAggregate('post', targetId);
  return { success: true };
}
