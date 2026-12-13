import { describe, expect, it } from 'vitest';
import { createReviewsLoaders } from '@/modules/reviews/loaders';
import { fakeAdminDb } from './support/fake-admin-db';

const review = {
  id: 'r1', targetId: 'post-1', rating: 5, body: 'Magnifique',
  state: 'pending', createdAt: new Date('2026-03-01'),
};
const votes = [
  { reviewId: 'r1', userId: 'u1', userName: 'Camille' },
  { reviewId: 'r1', userId: 'u2', userName: 'Julien' },
];

describe('Reviews admin loaders', () => {
  it('réunit les avis en attente des deux cibles et les pagine', async () => {
    const { database } = fakeAdminDb([[review], [], [], []]);
    const loaders = createReviewsLoaders(database as never);

    const result = await loaders.listAdminPendingReviews({ page: 1, limit: 1 });

    expect(result.items).toEqual([{ ...review, kind: 'post' }]);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.totalPages).toBe(1);
  });

  it('filtre et pagine les votes utiles', async () => {
    const { database } = fakeAdminDb([votes, []]);
    const loaders = createReviewsLoaders(database as never);

    const result = await loaders.listAdminHelpfulVotes({
      page: 2, search: 'camille', limit: 1,
    });

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
    expect(result.page).toBe(2);
  });
});
