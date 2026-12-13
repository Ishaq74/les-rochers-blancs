import { describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({ db: {} }));

import * as schema from '@/db/schema';
import { createHotelLoaders, PUBLIC_PARTNER_FALLBACKS } from '@/modules/hotel/loaders';

const rooms = [
  { id: 'r1', slug: 'chambre-nord', roomType: 'double', capacity: 2, pricePerNight: '120.00', isActive: true, sortOrder: 1 },
  { id: 'r2', slug: 'suite-sud', roomType: 'suite', capacity: 4, pricePerNight: '240.00', isActive: false, sortOrder: 2 },
  { id: 'r3', slug: 'chambre-ouest', roomType: 'twin', capacity: 2, pricePerNight: '90.00', isActive: true, sortOrder: 3 },
];
const roomTranslations = [
  { roomId: 'r1', locale: 'fr', name: 'Chambre Nord' },
  { roomId: 'r2', locale: 'fr', name: 'Suite Sud' },
  { roomId: 'r3', locale: 'fr', name: 'Chambre Ouest' },
];
const extras = [
  { id: 'e1', slug: 'petit-dejeuner', price: '12.00', isActive: true, sortOrder: 1 },
  { id: 'e2', slug: 'pension', price: '35.00', isActive: true, sortOrder: 2 },
];
const extraTranslations = [
  { extraId: 'e1', locale: 'fr', label: 'Petit-déjeuner' },
  { extraId: 'e2', locale: 'fr', label: 'Demi-pension' },
];
const openings = [
  { id: 'o1', season: 'summer', year: 2026, restaurantStartDate: '2026-03-09', restaurantEndDate: '2026-10-21', hotelStartDate: '2026-07-05', hotelEndDate: '2026-09-01', isActive: true, sortOrder: 1 },
  { id: 'o2', season: 'winter', year: 2025, restaurantStartDate: '2025-12-09', restaurantEndDate: '2026-04-02', hotelStartDate: '2025-12-21', hotelEndDate: '2026-01-07', isActive: false, sortOrder: 2 },
];
const openingTranslations = [
  { openingId: 'o1', locale: 'fr', title: 'Été 2026' },
  { openingId: 'o2', locale: 'fr', title: 'Hiver 2025' },
];
const partners = [
  { id: 'p1', slug: 'alpha', name: 'Alpha', websiteUrl: 'alpha.example.test', isActive: true, sortOrder: 2 },
  { id: 'p2', slug: 'beta', name: 'Beta', websiteUrl: 'beta.example.test', isActive: false, sortOrder: 1 },
  { id: 'p3', slug: 'gamma', name: 'Gamma', websiteUrl: null, isActive: true, sortOrder: 3 },
];

function fakeDatabase(overrides?: Map<object, unknown[]>) {
  const rows = new Map<object, unknown[]>([
    [schema.rooms, rooms],
    [schema.roomTranslations, roomTranslations],
    [schema.roomExtras, extras],
    [schema.roomExtraTranslations, extraTranslations],
    [schema.openings, openings],
    [schema.openingTranslations, openingTranslations],
    [schema.partners, partners],
  ]);
  for (const [table, value] of overrides ?? []) rows.set(table, value);
  return {
    select: () => ({
      from: (table: object) => ({
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          Promise.resolve(rows.get(table) ?? []).then(resolve, reject),
      }),
    }),
  };
}

describe('Hotel admin loaders', () => {
  it('search rooms across translations, orders by price and paginates', async () => {
    const loaders = createHotelLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminRooms({ search: 'chambre', sort: 'pricePerNight:desc', page: 2, limit: 1 });

    expect(result.items.map((item) => item.id)).toEqual(['r3']);
    expect(result.items[0].translations).toEqual([roomTranslations[2]]);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
  });

  it('filters extras by translated label', async () => {
    const loaders = createHotelLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminRoomExtras({ search: 'pension', sort: 'price:desc' });

    expect(result.items.map((item) => item.id)).toEqual(['e2']);
    expect(result.total).toBe(1);
  });

  it('searches and orders openings by year', async () => {
    const loaders = createHotelLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminOpenings({ search: 'hiver', sort: 'year:asc' });

    expect(result.items.map((item) => item.id)).toEqual(['o2']);
    expect(result.total).toBe(1);
  });

  it('searches partners and paginates in URL order', async () => {
    const loaders = createHotelLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminPartners({ search: 'example.test', sort: 'name:asc', page: 2, limit: 1 });

    expect(result.items.map((item) => item.id)).toEqual(['p2']);
    expect(result.total).toBe(2);
    expect(result.totalPages).toBe(2);
  });
});

describe('Hotel public loaders', () => {
  it('lists active rooms in sort order with translated names and locale fallback', async () => {
    const loaders = createHotelLoaders(fakeDatabase() as never);
    const expected = [
      { name: 'Chambre Nord', price: '120.00' },
      { name: 'Chambre Ouest', price: '90.00' },
    ];

    expect(await loaders.listPublicRooms('fr')).toEqual(expected);
    // The fake DB has no English translations: pickTranslation falls back to the default locale.
    expect(await loaders.listPublicRooms('en')).toEqual(expected);
  });

  it('falls back to the room slug when no translation exists', async () => {
    const loaders = createHotelLoaders(
      fakeDatabase(new Map([[schema.roomTranslations, []]])) as never,
    );

    expect(await loaders.listPublicRooms('fr')).toEqual([
      { name: 'chambre-nord', price: '120.00' },
      { name: 'chambre-ouest', price: '90.00' },
    ]);
  });

  it('lists active extras with translated labels or a slug/price fallback', async () => {
    const loaders = createHotelLoaders(fakeDatabase() as never);
    expect(await loaders.listPublicRoomExtras('fr')).toEqual([
      { label: 'Petit-déjeuner' },
      { label: 'Demi-pension' },
    ]);

    const withoutTranslations = createHotelLoaders(
      fakeDatabase(new Map([[schema.roomExtraTranslations, []]])) as never,
    );
    expect(await withoutTranslations.listPublicRoomExtras('fr')).toEqual([
      { label: 'petit-dejeuner — 12.00€' },
      { label: 'pension — 35.00€' },
    ]);
  });

  it('lists active partners in sort order with a logo fallback from the slug', async () => {
    const loaders = createHotelLoaders(fakeDatabase(new Map([[schema.partners, [
      { id: 'p4', slug: 'semnoz', name: 'Semnoz', websiteUrl: 'https://semnoz.example.test', isActive: true, sortOrder: 1 },
      { id: 'p5', slug: 'alpha', name: 'Alpha', websiteUrl: null, isActive: true, sortOrder: 2 },
      { id: 'p6', slug: 'beta', name: 'Beta', websiteUrl: null, isActive: false, sortOrder: 0 },
    ]]])) as never);

    expect(await loaders.listPublicPartners()).toEqual([
      { name: 'Semnoz', logoUrl: '/images/partners/semnoz.webp', websiteUrl: 'https://semnoz.example.test' },
      { name: 'Alpha', logoUrl: null, websiteUrl: null },
    ]);
  });

  it('uses the static partner logos when no active partner exists', async () => {
    const loaders = createHotelLoaders(fakeDatabase(new Map([[schema.partners, []]])) as never);

    expect(await loaders.listPublicPartners()).toEqual(PUBLIC_PARTNER_FALLBACKS);
    expect(PUBLIC_PARTNER_FALLBACKS).toHaveLength(6);
    expect(PUBLIC_PARTNER_FALLBACKS[0].logoUrl).toBe('/images/partners/alpes-bivouac.webp');
  });
});
