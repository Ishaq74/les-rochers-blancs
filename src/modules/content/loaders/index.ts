import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '@/db';
import { escapeLikePattern, paginate } from '@/core/localized-read';
import { freshness } from '@/core/freshness';
import { getSection, t, type Locale } from '@/core/i18n';
import {
  cmsContent,
  openings,
  openingTranslations,
  pageSections,
  rooms,
  siteSettings,
  themeSettings,
} from '@/modules/content/schema';
import { pages } from '@/db/schema';
import { createLegalLoaders } from '../legal';

type Database = typeof db;

export interface ThemeSetting {
  settingKey: string;
  settingValue: string;
  settingType: string;
  category: string;
}

export interface SiteSetting {
  settingKey: string;
  settingValue: string;
  settingType: string;
  category: string;
}

export interface SectionLayout {
  sectionKey: string;
  isVisible: boolean;
}

const DEFAULT_SECTION_ORDER = [
  'hero', 'openings', 'rooms', 'restaurant', 'menu', 'partners', 'access', 'contact',
];

export async function getThemeSettings(): Promise<ThemeSetting[]> {
  return freshness.read('theme', 'all', async () => db.select().from(themeSettings));
}

export async function getThemeCssOverrides(): Promise<string> {
  const settings = await getThemeSettings();
  if (!settings.length) return '';
  const vars = settings.map((item) => `--${item.settingKey}: ${item.settingValue};`).join('\n  ');
  return `:root {\n  ${vars}\n}`;
}

export async function getSiteSettings(): Promise<Map<string, string>> {
  return freshness.read('site', 'all', async () => {
    const rows = await db.select().from(siteSettings);
    return new Map(rows.map((row) => [row.settingKey, row.settingValue]));
  });
}

export async function getSetting(key: string, fallback: string, locale: Locale): Promise<string> {
  const settings = await getSiteSettings();
  const value = settings.get(key);
  if (value?.trim()) return value;
  if (!fallback) return '';
  return t(fallback, locale);
}

export async function getCmsContent(): Promise<Map<string, string>> {
  return freshness.read('cms', 'all', async () => {
    const rows = await db.select().from(cmsContent);
    return new Map(rows.map((row) => [`${row.sectionKey}.${row.locale}.${row.fieldKey}`, row.content]));
  });
}

// Le domaine légal lit le CMS et les réglages par les mêmes seams que `cms()` / `setting()`.
const legalLoaders = createLegalLoaders(getCmsContent, getSiteSettings);

export async function cms(
  section: string,
  field: string,
  locale: Locale,
  fallback?: string,
): Promise<string> {
  const content = await getCmsContent();
  const value = content.get(`${section}.${locale}.${field}`);
  if (value?.trim()) return value;
  const key = fallback ?? `${section}.${field}`;
  if (!key) return '';
  return t(key, locale);
}

export async function getPageSections(pageSlug = 'accueil'): Promise<SectionLayout[]> {
  return freshness.read('sections', pageSlug, async () => {
    const rows = await db.select().from(pageSections)
      .where(eq(pageSections.pageSlug, pageSlug))
      .orderBy(asc(pageSections.sortOrder));
    if (rows.length > 0) {
      return rows.map((row) => ({ sectionKey: row.sectionKey, isVisible: row.isVisible }));
    }
    return DEFAULT_SECTION_ORDER.map((key) => ({ sectionKey: key, isVisible: true }));
  });
}

export function createContentLoaders(database: Database = db) {
  return {
    getThemeSettings,
    getThemeCssOverrides,
    getSiteSettings,
    getSetting,
    getCmsContent,
    cms,
    getPageSections,

    text(section: string, field: string, locale: Locale, fallback?: string) {
      return cms(section, field, locale, fallback);
    },

    section(name: string, locale: Locale) {
      return getSection(name, locale);
    },

    legalSections(locale: Locale) {
      return legalLoaders.legalSections(locale);
    },

    setting(key: string, fallback: string, locale: Locale) {
      return getSetting(key, fallback, locale);
    },

    sections(pageSlug?: string) {
      return getPageSections(pageSlug);
    },

    site() {
      return getSiteSettings();
    },

    theme() {
      return getThemeSettings();
    },

    themeCss() {
      return getThemeCssOverrides();
    },

    listRooms() {
      return database.select({ id: rooms.id, slug: rooms.slug }).from(rooms).orderBy(asc(rooms.sortOrder));
    },

    listOpenings(locale: Locale) {
      return freshness.read('cms', `openings:${locale}`, async () => {
        const [rows, translations] = await Promise.all([
          database.select().from(openings)
            .where(eq(openings.isActive, true))
            .orderBy(desc(openings.year), asc(openings.sortOrder)),
          database.select().from(openingTranslations).where(eq(openingTranslations.locale, locale)),
        ]);
        const translationMap = new Map(translations.map((item) => [item.openingId, item]));
        return rows.map((row) => ({ ...row, translation: translationMap.get(row.id) }));
      });
    },

    /**
     * Liste d'administration des pages CMS : recherche et type portés par l'URL,
     * pagination possédée par le loader du domaine.
     */
    async listAdminPages(options: {
      page?: number;
      search?: string;
      type?: string;
      limit?: number;
    } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const conditions = [
        query ? or(ilike(pages.title, `%${query}%`), ilike(pages.slug, `%${query}%`)) : undefined,
        options.type === 'system' ? eq(pages.isSystem, true) : undefined,
        options.type === 'custom' ? eq(pages.isSystem, false) : undefined,
      ].filter((condition): condition is NonNullable<typeof condition> => Boolean(condition));
      const condition = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await database
        .select()
        .from(pages)
        .where(condition)
        .orderBy(asc(pages.sortOrder))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(pages).where(condition);
      return {
        items,
        total: total.value,
        page,
        totalPages: Math.ceil(total.value / limit),
      };
    },
  };
}

export const contentLoaders = createContentLoaders();
