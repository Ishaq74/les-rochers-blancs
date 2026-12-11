import { cms } from '@/lib/settings';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/core/catalogue';

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (character) => "\\" + character);
}

export function resolveLocale(locale: string): Locale {
  const normalized = locale.split("-")[0];
  return LOCALES.includes(normalized as Locale) ? (normalized as Locale) : DEFAULT_LOCALE;
}

export function pickTranslation<T extends { locale: string }>(
  translations: T[],
  locale: string,
): T | undefined {
  const resolved = resolveLocale(locale);
  return (
    translations.find((item) => item.locale === resolved) ??
    translations.find((item) => item.locale === DEFAULT_LOCALE)
  );
}

export function paginate(page: number, limit: number) {
  return { offset: (page - 1) * limit, limit };
}

export function sectionText(section: string, field: string, locale: Locale, fallback?: string) {
  return cms(section, field, locale, fallback);
}
