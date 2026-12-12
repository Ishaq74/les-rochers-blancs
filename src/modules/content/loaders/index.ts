import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { freshness } from '@/core/freshness';
import { cms } from '@/lib/settings';
import {
  getPageSections,
  getSetting,
  getSiteSettings,
  getThemeCssOverrides,
  getThemeSettings,
} from '@/lib/settings';
import { getSection, type Locale } from '@/lib/i18n';
import { openings, openingTranslations, rooms } from '@/modules/content/schema';

export const contentLoaders = {
  text(section: string, field: string, locale: Locale, fallback?: string) {
    return cms(section, field, locale, fallback);
  },

  section(section: string, locale: Locale) {
    return getSection(section, locale);
  },

  setting(key: string, fallback: string, locale: Locale) {
    return getSetting(key, fallback, locale);
  },

  sections(pageSlug = 'accueil') {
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
        db.select().from(openingTranslations)
          .where(eq(openingTranslations.locale, locale)),
      ]);
      const translationMap = new Map(translations.map((row) => [row.openingId, row]));
      return rows.map((row) => ({ ...row, translation: translationMap.get(row.id) }));
    });
  },
};
