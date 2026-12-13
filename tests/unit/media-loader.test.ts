import { describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({ db: {} }));

import { createMediaLoaders } from '@/modules/media/loaders';

const items = [
  { id: 'm1', originalFilename: 'chambre.jpg', folder: 'rooms', fileSize: 2048 },
  { id: 'm2', originalFilename: 'menu.pdf', folder: 'restaurant', fileSize: 1024 },
  { id: 'm3', originalFilename: 'chambre-2.jpg', folder: 'rooms', fileSize: 4096 },
];

function fakeDatabase() {
  const calls = { where: 0, orderBy: 0, limit: 0, offset: 0 };
  const chainFor = (isCount: boolean) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      where: () => { calls.where += 1; return chain; },
      orderBy: () => { calls.orderBy += 1; return chain; },
      limit: (value: number) => { calls.limit = value; return chain; },
      offset: (value: number) => { calls.offset = value; return chain; },
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(isCount ? [{ value: items.length }] : items).then(resolve, reject),
    };
    return chain;
  };
  return {
    database: {
      select: (fields?: unknown) => chainFor(Boolean(fields && typeof fields === 'object' && 'value' in fields)),
    },
    calls,
  };
}

describe('Media admin loader', () => {
  it('reads folder, search, sort and page from its options', async () => {
    const { database, calls } = fakeDatabase();
    const loaders = createMediaLoaders(database as never);
    const result = await loaders.listAdminMedia({
      folder: 'rooms', search: 'chambre', sort: 'fileSize_desc', page: 2, limit: 2,
    });

    expect(result.items).toEqual(items);
    expect(result.total).toBe(3);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(calls.where).toBe(2);
    expect(calls.orderBy).toBe(1);
    expect(calls.limit).toBe(2);
    expect(calls.offset).toBe(2);
  });

  it('uses defaults when no option is provided', async () => {
    const { database, calls } = fakeDatabase();
    const loaders = createMediaLoaders(database as never);
    const result = await loaders.listAdminMedia();

    expect(result.page).toBe(1);
    expect(result.totalPages).toBe(1);
    expect(calls.where).toBe(2);
  });
});
