import { describe, expect, it } from 'vitest';
import { createContentLoaders } from '@/modules/content/loaders';
import { fakeAdminDb } from './support/fake-admin-db';

const pages = [
  { id: '1', slug: 'accueil', title: 'Accueil', isSystem: true, sortOrder: 0, updatedAt: new Date('2026-01-01') },
  { id: '2', slug: 'a-propos', title: 'À propos', isSystem: false, sortOrder: 1, updatedAt: new Date('2026-01-02') },
];

describe('Content admin loader', () => {
  it('pagine et filtre les pages par recherche et type', async () => {
    const { database, state } = fakeAdminDb([pages, [{ value: pages.length }]]);
    const loaders = createContentLoaders(database as never);

    const result = await loaders.listAdminPages({
      page: 2, search: 'propos', type: 'custom', limit: 1,
    });

    expect(result.items).toEqual(pages);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(state.offsets).toEqual([1]);
    expect(state.limits).toEqual([1]);
    expect(state.whereArgs[0]).toBeTruthy();
  });

  it('ignore un type inconnu et laisse la liste sans condition', async () => {
    const { database, state } = fakeAdminDb([pages, [{ value: pages.length }]]);
    const loaders = createContentLoaders(database as never);

    await loaders.listAdminPages({ type: 'bogus' });

    expect(state.whereArgs[0]).toBeUndefined();
  });
});
