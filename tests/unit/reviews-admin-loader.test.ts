import { describe, expect, it } from 'vitest';
import { normalizeReviewStatus, createReviewsLoaders } from '@/modules/reviews/loaders';
import { reviewTable } from '@/modules/reviews/admin/columns';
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
  it('réunit les avis en attente et les pagine', async () => {
    const { database } = fakeAdminDb([[review], []]);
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

const mixed = [
  { ...review, kind: 'post' as const, id: 'r1', body: 'Excellent', state: 'approved', createdAt: new Date('2026-03-03') },
  { ...review, kind: 'post' as const, id: 'r2', body: 'En attente', state: 'pending', createdAt: new Date('2026-03-02') },
  { ...review, kind: 'post' as const, id: 'r3', body: 'Mauvais', state: 'rejected', createdAt: new Date('2026-03-01') },
];

function loaderForRows(rows: unknown[]) {
  const { database } = fakeAdminDb([rows, []]);
  return createReviewsLoaders(database as never);
}

describe('Review status filtering', () => {
  it('normalise le filtre : inconnu et chaîne vide signifient « tous »', () => {
    expect(normalizeReviewStatus(undefined)).toBe('all');
    expect(normalizeReviewStatus('')).toBe('all');
    expect(normalizeReviewStatus('bogus')).toBe('all');
    for (const status of ['all', 'pending', 'approved', 'rejected']) {
      expect(normalizeReviewStatus(status)).toBe(status);
    }
  });

  it('liste tous les statuts par défaut, les plus récents d’abord', async () => {
    const result = await loaderForRows(mixed).listAdminReviews();

    expect(result.items.map((item) => item.id)).toEqual(['r1', 'r2', 'r3']);
    expect(result.total).toBe(3);
  });

  it('filtre chaque statut sans toucher aux transitions de modération', async () => {
    for (const status of ['pending', 'approved', 'rejected'] as const) {
      const result = await loaderForRows(mixed).listAdminReviews({ status });
      expect(result.items.map((item) => item.state)).toEqual([status]);
      expect(result.total).toBe(1);
    }
  });

  it('combine filtre de statut, recherche et pagination', async () => {
    const result = await loaderForRows(mixed).listAdminReviews({
      status: 'all', search: 'attente', page: 1, limit: 1,
    });

    expect(result.items.map((item) => item.id)).toEqual(['r2']);
    expect(result.total).toBe(1);
  });

  it('garde la vue historique « en attente » inchangée', async () => {
    const result = await loaderForRows(mixed).listAdminPendingReviews();
    expect(result.items.map((item) => item.id)).toEqual(['r2']);
  });

  it('expose le filtre et le statut dans le descripteur de table', () => {
    const context = { lang: 'fr' as const, result: { items: [], total: 0, page: 1, totalPages: 1 } };
    const filters = reviewTable.filters!(context);
    expect(filters).toHaveLength(1);
    expect(filters[0].param).toBe('status');
    expect(filters[0].options.map((option) => option.value)).toEqual(['', 'pending', 'approved', 'rejected']);
    expect(reviewTable.columns(context).map((column) => column.key)).toContain('status');
    const row = reviewTable.formatRow(mixed[0], context);
    expect(JSON.parse(row.id)).toMatchObject({ id: 'r1', state: 'approved' });
    expect(row.status).toBe('Approuvé');
  });
});
