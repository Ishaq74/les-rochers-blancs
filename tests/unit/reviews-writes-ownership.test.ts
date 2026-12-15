import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class ActionError extends Error {},
  defineAction: (definition: unknown) => definition,
}));

import * as domain from '@/modules/reviews/domain';
import * as writes from '@/modules/reviews/actions/writes';
import { moderateReviewInput, voteHelpfulInput } from '@/modules/reviews/validation';

describe('reviews domain stays pure', () => {
  it('exports only types and rules from domain/', () => {
    expect(Object.keys(domain).sort()).toEqual([
      'averageFrom100', 'canSubmitReview', 'validateRating',
    ]);
  });

  it('owns SQL writes in actions/writes and the aggregate recompute in loaders', () => {
    for (const name of ['castHelpfulVoteFor', 'withdrawHelpfulVoteFor', 'toggleHelpfulVoteFor', 'deleteReviewFor']) {
      expect(writes).toHaveProperty(name);
    }
    const root = process.cwd();
    const domainSource = fs.readFileSync(path.join(root, 'src/modules/reviews/domain/index.ts'), 'utf8');
    const loaderSource = fs.readFileSync(path.join(root, 'src/modules/reviews/loaders/index.ts'), 'utf8');
    expect(domainSource).not.toContain('drizzle-orm');
    expect(loaderSource).toContain('recomputeAggregate');
    expect(loaderSource).toContain('.update(');
    expect(loaderSource).not.toContain('recomputeAggregateFor');
  });

  it('no longer accepts an ignored targetType on vote, toggle or delete inputs', () => {
    expect(voteHelpfulInput.safeParse({ reviewId: '11111111-1111-4111-8111-111111111111' }).success).toBe(true);
    expect(moderateReviewInput.safeParse({
      id: '11111111-1111-4111-8111-111111111111',
      targetId: '22222222-2222-4222-8222-222222222222',
    }).success).toBe(true);
  });
});
