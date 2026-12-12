import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { freshness } from '@/core/freshness';
import { getSection, t, type Locale } from '@/lib/i18n';
import {
  cmsContent,
  openings,
  openingTranslations,
  pageSections,
  rooms,
  siteSettings,
  themeSettings,
} from '@/modules/content/schema';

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

export function createContentLoaders() {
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
      return db.select({ id: rooms.id, slug: rooms.slug }).from(rooms).orderBy(asc(rooms.sortOrder));
    },

    listOpenings(locale: Locale) {
      return freshness.read('cms', `openings:${locale}`, async () => {
        const [rows, translations] = await Promise.all([
          db.select().from(openings)
            .where(eq(openings.isActive, true))
            .orderBy(desc(openings.year), asc(openings.sortOrder)),
          db.select().from(openingTranslations).where(eq(openingTranslations.locale, locale)),
        ]);
        const translationMap = new Map(translations.map((item) => [item.openingId, item]));
        return rows.map((row) => ({ ...row, translation: translationMap.get(row.id) }));
      });
    },
  };
}

export const contentLoaders = createContentLoaders();
