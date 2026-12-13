import { describe, expect, it } from 'vitest';
import { createServicesLoaders } from '@/modules/services/loaders';
import { fakeAdminDb } from './support/fake-admin-db';

const services = [
  { id: 's1', slug: 'first', isActive: true, sortOrder: 1 },
  { id: 's2', slug: 'second', isActive: false, sortOrder: 2 },
];

const translations = [
  { serviceId: 's1', locale: 'fr', name: 'Premier' },
  { serviceId: 's1', locale: 'en', name: 'First' },
  { serviceId: 's2', locale: 'fr', name: 'Deuxième' },
];

describe('Services admin loader', () => {
  it('retourne les services avec leurs traductions dans l’ordre des noms', async () => {
    const { database } = fakeAdminDb([services, translations]);
    const loaders = createServicesLoaders(database as never);

    const result = await loaders.listAdminServices();

    expect(result.items.map((item) => item.name)).toEqual(['Deuxième', 'Premier']);
    expect(result.items[1].translations).toHaveLength(2);
  });

  it('filtre par recherche et trie les noms à l’envers', async () => {
    const { database, state } = fakeAdminDb([
      [{ serviceId: 's1' }],
      services,
      translations,
    ]);
    const loaders = createServicesLoaders(database as never);

    const result = await loaders.listAdminServices({ search: 'premier', sortOrder: 'name:desc' });

    expect(result.items.map((item) => item.name)).toEqual(['Premier', 'Deuxième']);
    expect(state.whereArgs[0]).toBeTruthy();
  });

  it('trie par ordre d’affichage et ignore un tri inconnu', async () => {
    const ordered = fakeAdminDb([services, translations]);
    const loadersByOrder = createServicesLoaders(ordered.database as never);
    expect((await loadersByOrder.listAdminServices({ sortOrder: 'sortOrder:asc' }))
      .items.map((item) => item.slug)).toEqual(['first', 'second']);

    const fallback = fakeAdminDb([services, translations]);
    const loadersByDefault = createServicesLoaders(fallback.database as never);
    expect((await loadersByDefault.listAdminServices({ sortOrder: 'bogus' }))
      .items.map((item) => item.slug)).toEqual(['second', 'first']);
  });
});
