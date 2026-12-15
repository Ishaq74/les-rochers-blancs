import { getSection, type Locale } from '@/core/i18n';
import { interpolateLegalText } from './template-vars';

/** Clés CMS de la page légale, dans l'ordre des onglets (index i18n 0 à 3). */
export const LEGAL_PAGE_SLUG = 'legal';
export const LEGAL_SECTION_KEYS = ['legal_mentions', 'legal_privacy', 'legal_cgv', 'legal_cookies'] as const;
export type LegalSectionKey = (typeof LEGAL_SECTION_KEYS)[number];

export interface LegalItem {
  question: string;
  answer: string;
}

export interface LegalSection {
  id: string;
  title: string;
  intro?: string;
  items: LegalItem[];
}

export interface LegalSectionsView {
  eyebrow: string;
  heading: string;
  sections: LegalSection[];
}

function nonBlank(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function itemsFromI18n(value: unknown): LegalItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const { question, answer } = entry as Record<string, unknown>;
    return typeof question === 'string' && typeof answer === 'string' ? [{ question, answer }] : [];
  });
}

function sectionFromI18n(value: unknown, index: number): LegalSection | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const row = value as Record<string, unknown>;
  const title = nonBlank(row.title);
  if (!title) return undefined;
  const intro = nonBlank(row.intro);
  return {
    id: nonBlank(row.id) ?? LEGAL_SECTION_KEYS[index] ?? `section-${index}`,
    title,
    ...(intro ? { intro } : {}),
    items: itemsFromI18n(row.items),
  };
}

/** Vue i18n d'origine : sert de base et de repli pour chaque section CMS. */
export function legalFallbackView(locale: Locale): LegalSectionsView {
  const raw = getSection(LEGAL_PAGE_SLUG, locale);
  const entries = Array.isArray(raw.sections) ? raw.sections : [];
  return {
    eyebrow: nonBlank(raw.eyebrow) ?? '',
    heading: nonBlank(raw.heading) ?? '',
    sections: entries
      .map((entry, index) => sectionFromI18n(entry, index))
      .filter((section): section is LegalSection => Boolean(section)),
  };
}

/** Parse la chaîne JSON `items` sans jamais laisser une valeur invalide atteindre la page. */
export function parseLegalItems(value: string | undefined): LegalItem[] | undefined {
  if (!nonBlank(value)) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return undefined;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return undefined;
  const items: LegalItem[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') return undefined;
    const { question, answer } = entry as Record<string, unknown>;
    if (typeof question !== 'string' || typeof answer !== 'string') return undefined;
    items.push({ question, answer });
  }
  return items;
}

/**
 * Applique les lignes CMS (`<sectionKey>.<locale>.<fieldKey>`) à la vue i18n.
 * Un champ CMS absent ou invalide est remplacé par sa valeur i18n, section par section.
 * Les réglages du site sont résolus ici, au seam : la page reste un adaptateur.
 */
export function buildLegalSections(
  cms: ReadonlyMap<string, string>,
  locale: Locale,
  settings: ReadonlyMap<string, string> = new Map<string, string>(),
): LegalSectionsView {
  const fallback = legalFallbackView(locale);
  const normalizedLocale = locale.split('-')[0];
  const sections = fallback.sections.map((section, index) => {
    const key = LEGAL_SECTION_KEYS[index];
    if (!key) return section;
    const value = (field: string) => cms.get(`${key}.${normalizedLocale}.${field}`);
    const title = nonBlank(value('title'));
    const intro = nonBlank(value('intro'));
    const items = parseLegalItems(value('items'));
    return {
      ...section,
      title: title ?? section.title,
      ...(intro ? { intro } : {}),
      items: items ?? section.items,
    };
  });

  return {
    eyebrow: fallback.eyebrow,
    heading: fallback.heading,
    sections: sections.map((section) => ({
      ...section,
      title: interpolateLegalText(section.title, settings),
      ...(section.intro ? { intro: interpolateLegalText(section.intro, settings) } : {}),
      items: section.items.map((item) => ({
        question: interpolateLegalText(item.question, settings),
        answer: interpolateLegalText(item.answer, settings),
      })),
    })),
  };
}
