import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/core/catalogue';
import { readPublic } from '@/core/public-read';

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

/** Filtre des lectures déjà localisées sans laisser un caractère joker passer. */
export function filterLocalized<T>(
  items: T[],
  search: string | undefined,
  fields: ReadonlyArray<keyof T>,
): T[] {
  return readPublic({
    rows: items,
    locale: DEFAULT_LOCALE,
    toLocalized: (item) => item,
    matches: (item, query) => fields.some((field) => {
      const value = item[field];
      return typeof value === 'string' && value.toLowerCase().includes(query);
    }),
    search,
    page: 1,
    limit: items.length || 1,
  }).items;
}
