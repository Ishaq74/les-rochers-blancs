import { beforeEach, describe, expect, it, vi } from 'vitest';
import { freshness } from '@/core/freshness';

const { database, state } = vi.hoisted(() => {
  const state = { selects: 0 };
  const database = {
    select: () => {
      state.selects += 1;
      return {
        from: () => Promise.resolve([
          { id: 'p1', slug: 'alpha', name: 'Alpha', logoUrl: null, websiteUrl: null, isActive: true, sortOrder: 1 },
        ]),
      };
    },
  };
  return { database, state };
});

vi.mock('@/db', () => ({ db: database }));

import { createHotelLoaders } from '@/modules/hotel/loaders';

describe('public loader cache seam', () => {
  beforeEach(() => {
    state.selects = 0;
    freshness.declareChange('cms');
  });

  it('reuses a public list read until a cms change is declared', async () => {
    const loaders = createHotelLoaders();

    const first = await loaders.listPublicPartners();
    await loaders.listPublicPartners();
    expect(state.selects).toBe(1);
    expect(first.map((partner) => partner.name)).toEqual(['Alpha']);

    freshness.declareChange('site');
    await loaders.listPublicPartners();
    expect(state.selects).toBe(1);

    freshness.declareChange('cms');
    await loaders.listPublicPartners();
    expect(state.selects).toBe(2);
  });

  it('keeps injected databases isolated from the production cache', async () => {
    const injected = { ...database, select: database.select };
    const loaders = createHotelLoaders(injected as never);

    await loaders.listPublicPartners();
    await loaders.listPublicPartners();
    expect(state.selects).toBe(1);
  });
});
