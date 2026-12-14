/**
 * Pure rules and types of the reviews domain. No database, no I/O: SQL writes
 * live in `actions/writes.ts` and the denormalised aggregate recompute lives in
 * `loaders/index.ts`.
 */

/** Un vote utile est unique par Review et par Account. */
export type HelpfulVoteResult = { voted: boolean; helpfulCount: number };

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
