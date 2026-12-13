import { describe, expect, it } from 'vitest';
import { createGuestRecordsLoaders } from '@/modules/guest-records/loaders';

const clients = [
  { id: '1', firstName: 'Camille', lastName: 'Martin', email: 'camille@example.test' },
  { id: '2', firstName: 'Julien', lastName: 'Bernard', email: 'julien@example.test' },
];

function fakeDatabase() {
  const chainFor = (isCount: boolean) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      offset: async () => clients,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(isCount ? [{ value: clients.length }] : clients).then(resolve, reject),
    };
    return chain;
  };
  return { select: (fields?: unknown) => chainFor(Boolean(fields)) };
}

describe('GuestRecords admin loader', () => {
  it('retourne des lignes et des métadonnées de pagination par le seam du loader', async () => {
    const loaders = createGuestRecordsLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminClients({ page: 2, search: 'martin', limit: 1 });

    expect(result.items).toEqual(clients);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
  });
});
