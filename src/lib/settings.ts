import { db } from '@/db';
import { themeSettings, siteSettings, cmsContent, pageSections } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { t, type Locale } from '@/lib/i18n';
import { freshness } from '@/core/freshness';

// =====================================================
// THEME SETTINGS — CSS custom properties from DB
// =====================================================

export interface ThemeSetting {
  settingKey: string;
  settingValue: string;
  settingType: string;
  category: string;
}

export async function getThemeSettings(): Promise<ThemeSetting[]> {
  return freshness.read('theme', 'all', async () => db.select().from(themeSettings));
}

/**
 * Generate inline CSS custom properties from theme_settings.
 * Keys like "primary-color" become "--primary-color: #value".
 */
export async function getThemeCssOverrides(): Promise<string> {
  const settings = await getThemeSettings();
  if (!settings.length) return '';
  const vars = settings
    .map((s) => `--${s.settingKey}: ${s.settingValue};`)
    .join('\n  ');
  return `:root {\n  ${vars}\n}`;
}

// =====================================================
// SITE SETTINGS — Contact info, social, general config
// =====================================================

export interface SiteSetting {
  settingKey: string;
  settingValue: string;
  settingType: string;
  category: string;
}

export async function getSiteSettings(): Promise<Map<string, string>> {
  return freshness.read('site', 'all', async () => {
    const rows = await db.select().from(siteSettings);
    return new Map(rows.map((r) => [r.settingKey, r.settingValue]));
  });
}

/**
 * Get a site setting with i18n fallback.
 * siteKey: the DB key (e.g. "contact_phone")
 * i18nKey: the translation key fallback (e.g. "contact.phoneValue")
 */
export async function getSetting(siteKey: string, i18nKey: string, locale: Locale): Promise<string> {
  const settings = await getSiteSettings();
  const val = settings.get(siteKey);
  if (val && val.trim()) return val;
  if (!i18nKey) return '';
  return t(i18nKey, locale);
}

// =====================================================
// CMS CONTENT — Section-based content from DB with i18n fallback
// =====================================================

export async function getCmsContent(): Promise<Map<string, string>> {
  return freshness.read('cms', 'all', async () => {
    const rows = await db.select().from(cmsContent);
    return new Map(rows.map((r) => [`${r.sectionKey}.${r.locale}.${r.fieldKey}`, r.content]));
  });
}

/**
 * Get CMS content with i18n fallback.
 * sectionKey: DB section (e.g. "hero")
 * fieldKey: DB field (e.g. "title")
 * i18nKey: translation key fallback (e.g. "hero.title")
 */
export async function cms(sectionKey: string, fieldKey: string, locale: Locale, i18nKey?: string): Promise<string> {
  const content = await getCmsContent();
  const val = content.get(`${sectionKey}.${locale}.${fieldKey}`);
  if (val && val.trim()) return val;
  // Fallback to i18n
  const fallbackKey = i18nKey ?? `${sectionKey}.${fieldKey}`;
  if (!fallbackKey) return '';
  return t(fallbackKey, locale);
}

// =====================================================
// PAGE SECTIONS — Ordering & visibility
// =====================================================

const DEFAULT_SECTION_ORDER = [
  'hero', 'openings', 'rooms', 'restaurant', 'menu', 'partners', 'access', 'contact',
];

export interface SectionLayout {
  sectionKey: string;
  isVisible: boolean;
}

export async function getPageSections(pageSlug = 'accueil'): Promise<SectionLayout[]> {
  return freshness.read('sections', pageSlug, async () => {
    const rows = await db.select().from(pageSections)
      .where(eq(pageSections.pageSlug, pageSlug))
      .orderBy(asc(pageSections.sortOrder));
    if (rows.length > 0) {
      return rows.map((r) => ({ sectionKey: r.sectionKey, isVisible: r.isVisible }));
    }
    return DEFAULT_SECTION_ORDER.map((key) => ({ sectionKey: key, isVisible: true }));
  });
}
