/**
 * Pure helpers shared by the structured legal-page editor and its unit tests.
 * No DOM, no actions: the editor serialises `items` to JSON only after these
 * guards have accepted the data.
 */

export const LEGAL_SECTION_KEYS = ['legal_mentions', 'legal_privacy', 'legal_cgv', 'legal_cookies'] as const;
export const LEGAL_FIELD_KEYS = ['title', 'intro', 'items'] as const;

export type LegalSectionKey = (typeof LEGAL_SECTION_KEYS)[number];
export type LegalFieldKey = (typeof LEGAL_FIELD_KEYS)[number];

export interface LegalQaItem {
  question: string;
  answer: string;
}

export type ParseItemsResult =
  | { ok: true; items: LegalQaItem[] }
  | { ok: false; reason: 'invalid-json' | 'invalid-shape' };

/** Type guard for a single `{ question, answer }` pair. */
export function isQaItem(value: unknown): value is LegalQaItem {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.question === 'string' && typeof record.answer === 'string';
}

/**
 * Parse the JSON stored in the `items` cms_content field.
 * Malformed or badly shaped content is reported instead of throwing, so the
 * editor can show a localized warning and fall back to an empty list.
 */
export function parseItems(raw: string | null | undefined): ParseItemsResult {
  if (raw == null || raw.trim() === '') return { ok: true, items: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'invalid-json' };
  }

  if (!Array.isArray(parsed) || !parsed.every(isQaItem)) {
    return { ok: false, reason: 'invalid-shape' };
  }

  return {
    ok: true,
    items: parsed.map((item) => ({ question: item.question, answer: item.answer })),
  };
}

/** Trim both halves and drop entirely empty pairs (mirrors the FAQ editor UX). */
export function normalizeItems(items: readonly LegalQaItem[]): LegalQaItem[] {
  return items
    .map((item) => ({
      question: String(item.question ?? '').trim(),
      answer: String(item.answer ?? '').trim(),
    }))
    .filter((item) => item.question !== '' || item.answer !== '');
}

/**
 * Serialise items for `upsertCmsContent`. Throws on invalid shape so callers
 * can reject the payload *before* touching the database.
 */
export function serializeItems(items: readonly LegalQaItem[]): string {
  if (!Array.isArray(items) || !items.every(isQaItem)) {
    throw new Error('invalid-shape');
  }
  return JSON.stringify(items.map((item) => ({ question: item.question, answer: item.answer })));
}
