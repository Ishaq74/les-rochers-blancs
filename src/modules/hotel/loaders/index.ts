import { db as defaultDb } from '@/db';
import * as schema from '@/db/schema';
import { pickTranslation } from '@/core/localized-read';
import { freshnessFor } from '@/core/freshness';
import { DEFAULT_PARTNER_LOGOS, normalizeSlug } from '@/modules/gallery/domain/default-media';

type Database = typeof defaultDb;

export interface PublicPartner {
  name: string;
  logoUrl: string | null;
  websiteUrl: string | null;
}

/** Static logos used when the partners table is empty or unavailable. */
export const PUBLIC_PARTNER_FALLBACKS: PublicPartner[] = [
  { name: 'Alpes Bivouac', logoUrl: DEFAULT_PARTNER_LOGOS['alpes-bivouac'], websiteUrl: null },
  { name: 'AMT Organisation', logoUrl: DEFAULT_PARTNER_LOGOS['amt-organisation'], websiteUrl: null },
  { name: 'Annecy Aventure', logoUrl: DEFAULT_PARTNER_LOGOS['annecy-aventure'], websiteUrl: null },
  { name: 'Annecy Takamaka', logoUrl: DEFAULT_PARTNER_LOGOS['annecy-takamaka'], websiteUrl: null },
  { name: 'Que Faire a Annecy', logoUrl: DEFAULT_PARTNER_LOGOS['que-faire-a-annecy'], websiteUrl: null },
  { name: 'Semnoz', logoUrl: DEFAULT_PARTNER_LOGOS.semnoz, websiteUrl: null },
];

export interface AdminListOptions {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  locale?: string;
}

interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

function paginateItems<T>(items: T[], options: AdminListOptions): PageResult<T> {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, options.limit ?? 20);
  const total = items.length;
  return {
    items: items.slice((page - 1) * limit, page * limit),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

function searchTerms(options: AdminListOptions): string[] {
  return options.search?.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? [];
}

function matches(values: Array<string | number | null | undefined>, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const haystack = values.map((value) => String(value ?? '').toLowerCase());
  return terms.every((term) => haystack.some((value) => value.includes(term)));
}

function translated<Row extends { id: string }, Translation extends { locale: string }>(
  rows: Row[],
  translations: Translation[],
  foreignKey: keyof Translation,
): Array<Row & { translations: Translation[] }> {
  return rows.map((row) => ({
    ...row,
    translations: translations.filter((item) => item[foreignKey] === row.id),
  }));
}

export function createHotelLoaders(database: Database = defaultDb) {
  const cache = freshnessFor(database, defaultDb);

  return {
    // --- Public reads: locale fallback stays in the module, never in a page ---

    async listPublicRooms(locale: string): Promise<Array<{ name: string; price: string }>> {
      return cache.read('cms', `rooms:${locale}`, async () => {
        const [rows, translations] = await Promise.all([
          database.select().from(schema.rooms),
          database.select().from(schema.roomTranslations),
        ]);
        return rows
          .filter((row) => row.isActive)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((row) => ({
            name: pickTranslation(
              translations.filter((item) => item.roomId === row.id),
              locale,
            )?.name ?? row.slug,
            price: row.pricePerNight,
          }));
      });
    },

    async listPublicRoomExtras(locale: string): Promise<Array<{ label: string }>> {
      return cache.read('cms', `room-extras:${locale}`, async () => {
        const [rows, translations] = await Promise.all([
          database.select().from(schema.roomExtras),
          database.select().from(schema.roomExtraTranslations),
        ]);
        return rows
          .filter((row) => row.isActive)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((row) => ({
            label: pickTranslation(
              translations.filter((item) => item.extraId === row.id),
              locale,
            )?.label ?? (row.price ? `${row.slug} — ${row.price}€` : row.slug),
          }));
      });
    },

    async listPublicPartners(): Promise<PublicPartner[]> {
      return cache.read('cms', 'partners:all', async () => {
        const rows = await database.select().from(schema.partners);
        const active = rows
          .filter((row) => row.isActive)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        if (active.length === 0) return PUBLIC_PARTNER_FALLBACKS;
        return active.map((row) => {
          const normalized = normalizeSlug(row.slug || row.name || '');
          return {
            name: row.name,
            logoUrl: row.logoUrl || DEFAULT_PARTNER_LOGOS[normalized] || null,
            websiteUrl: row.websiteUrl,
          };
        });
      });
    },

    async listAdminRooms(options: AdminListOptions = {}) {
      const [rows, translations] = await Promise.all([
        database.select().from(schema.rooms),
        database.select().from(schema.roomTranslations),
      ]);
      const locale = options.locale ?? 'fr';
      const items = translated(rows, translations, 'roomId');
      const nameOf = (row: (typeof items)[number]) =>
        pickTranslation(row.translations, locale)?.name ?? '';
      const filtered = items.filter((row) => matches([
        nameOf(row), row.slug, row.roomType, row.pricePerNight,
      ], searchTerms(options)));
      const sorted = [...filtered].sort((a, b) => {
        switch (options.sort) {
          case 'name:desc': return nameOf(b).localeCompare(nameOf(a));
          case 'pricePerNight:asc': return Number(a.pricePerNight) - Number(b.pricePerNight);
          case 'pricePerNight:desc': return Number(b.pricePerNight) - Number(a.pricePerNight);
          case 'name:asc': return nameOf(a).localeCompare(nameOf(b));
          default: return a.sortOrder - b.sortOrder || nameOf(a).localeCompare(nameOf(b));
        }
      });
      return paginateItems(sorted, options);
    },

    async listAdminRoomExtras(options: AdminListOptions = {}) {
      const [rows, translations] = await Promise.all([
        database.select().from(schema.roomExtras),
        database.select().from(schema.roomExtraTranslations),
      ]);
      const locale = options.locale ?? 'fr';
      const items = translated(rows, translations, 'extraId');
      const labelOf = (row: (typeof items)[number]) =>
        pickTranslation(row.translations, locale)?.label ?? '';
      const filtered = items.filter((row) => matches([
        labelOf(row), row.slug, row.price,
      ], searchTerms(options)));
      const sorted = [...filtered].sort((a, b) => {
        switch (options.sort) {
          case 'label:desc': return labelOf(b).localeCompare(labelOf(a));
          case 'price:asc': return Number(a.price ?? 0) - Number(b.price ?? 0);
          case 'price:desc': return Number(b.price ?? 0) - Number(a.price ?? 0);
          case 'label:asc': return labelOf(a).localeCompare(labelOf(b));
          default: return a.sortOrder - b.sortOrder || labelOf(a).localeCompare(labelOf(b));
        }
      });
      return paginateItems(sorted, options);
    },

    async listAdminOpenings(options: AdminListOptions = {}) {
      const [rows, translations] = await Promise.all([
        database.select().from(schema.openings),
        database.select().from(schema.openingTranslations),
      ]);
      const locale = options.locale ?? 'fr';
      const items = translated(rows, translations, 'openingId');
      const titleOf = (row: (typeof items)[number]) =>
        pickTranslation(row.translations, locale)?.title ?? '';
      const filtered = items.filter((row) => matches([
        titleOf(row), row.season, row.year,
      ], searchTerms(options)));
      const sorted = [...filtered].sort((a, b) => {
        switch (options.sort) {
          case 'year:asc': return a.year - b.year;
          case 'season:asc': return a.season.localeCompare(b.season) || b.year - a.year;
          default: return b.year - a.year || a.sortOrder - b.sortOrder;
        }
      });
      return paginateItems(sorted, options);
    },

    async listAdminPartners(options: AdminListOptions = {}) {
      const rows = await database.select().from(schema.partners);
      const filtered = rows.filter((row) => matches([
        row.name, row.slug, row.websiteUrl,
      ], searchTerms(options)));
      const sorted = [...filtered].sort((a, b) => {
        switch (options.sort) {
          case 'name:desc': return b.name.localeCompare(a.name);
          case 'sortOrder:asc': return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);
          default: return a.name.localeCompare(b.name);
        }
      });
      return paginateItems(sorted, options);
    },
  };
}

export const hotelLoaders = createHotelLoaders();
