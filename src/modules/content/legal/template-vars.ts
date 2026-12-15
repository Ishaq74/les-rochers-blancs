/**
 * Variables `{{key}}` de la page légale.
 *
 * Ce système est volontairement distinct de l'interpolateur email `{name}` de
 * `src/smtp/templates/i18n.ts` : les jetons légaux sont résolus depuis les
 * réglages du site, et jamais depuis un objet de données de message.
 */

export type LegalTemplateVarGroup = 'legal' | 'brand' | 'contact';

export interface LegalTemplateVar {
  key: string;
  group: LegalTemplateVarGroup;
}

/** Une seule liste de descripteurs, partagée par le loader et l'éditeur admin. */
export const LEGAL_TEMPLATE_VARS: readonly LegalTemplateVar[] = [
  { key: 'legal_company_form', group: 'legal' },
  { key: 'legal_siret', group: 'legal' },
  { key: 'legal_vat', group: 'legal' },
  { key: 'legal_rcs', group: 'legal' },
  { key: 'legal_publishing_director', group: 'legal' },
  { key: 'legal_host_name', group: 'legal' },
  { key: 'legal_host_address', group: 'legal' },
  { key: 'legal_host_phone', group: 'legal' },
  { key: 'legal_host_website', group: 'legal' },
  { key: 'legal_photo_credits', group: 'legal' },
  { key: 'legal_mediator', group: 'legal' },
  { key: 'brand_name', group: 'brand' },
  { key: 'contact_address', group: 'contact' },
  { key: 'contact_phone', group: 'contact' },
  { key: 'contact_email', group: 'contact' },
];

export const LEGAL_TEMPLATE_KEYS: readonly string[] = LEGAL_TEMPLATE_VARS.map((item) => item.key);

const KNOWN_KEYS = new Set<string>(LEGAL_TEMPLATE_KEYS);
const TOKEN = /\{\{\s*([^{}\n]*?)\s*\}\}/g;
const STRAY_DELIMITER = /\{\{|\}\}/g;

function resolveValue(key: string, settingsMap: ReadonlyMap<string, string>): string {
  const value = settingsMap.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Remplace `{{key}}` par la valeur du réglage correspondant.
 * Une clé inconnue ou un réglage absent/vide devient une chaîne vide ; les
 * jetons malformés sont laissés tels quels.
 */
export function interpolateLegalText(
  text: string,
  settingsMap: ReadonlyMap<string, string> = new Map<string, string>(),
): string {
  if (typeof text !== 'string' || !text.includes('{{')) return text;
  return text.replace(TOKEN, (_match, rawKey: string) => {
    const key = rawKey.trim();
    if (!KNOWN_KEYS.has(key)) return '';
    return resolveValue(key, settingsMap);
  });
}

export type LegalTokenState = 'valid' | 'unknown' | 'empty' | 'malformed';

export interface LegalPreviewSegment {
  kind: 'text' | 'token';
  /** Texte brut pour un segment de texte, jeton complet ou délimiteur isolé. */
  raw: string;
  /** Clé résolue (absente pour un jeton malformé). */
  key?: string;
  state?: LegalTokenState;
  value?: string;
}

/** État d'un jeton, utilisé par l'aperçu de l'éditeur (sans mutation du texte). */
export function legalTokenState(
  key: string,
  settingsMap: ReadonlyMap<string, string>,
): Exclude<LegalTokenState, 'malformed'> {
  if (!KNOWN_KEYS.has(key)) return 'unknown';
  return resolveValue(key, settingsMap) ? 'valid' : 'empty';
}

/**
 * Découpe un texte en segments pour l'aperçu admin. Les jetons valides
 * portent leur valeur résolue ; les jetons inconnus/vides/malformés portent
 * leur état, afin que l'éditeur affiche un libellé localisé.
 */
export function previewLegalText(
  text: string,
  settingsMap: ReadonlyMap<string, string> = new Map<string, string>(),
): LegalPreviewSegment[] {
  if (typeof text !== 'string' || text === '') return [];
  const segments: LegalPreviewSegment[] = [];
  let cursor = 0;

  const pushText = (raw: string) => {
    if (raw) segments.push({ kind: 'text', raw });
  };

  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    pushText(text.slice(cursor, index));
    const key = (match[1] ?? '').trim();
    const state = key === '' ? 'malformed' : legalTokenState(key, settingsMap);
    segments.push({
      kind: 'token',
      raw: match[0],
      key: key || undefined,
      state,
      value: state === 'valid' ? resolveValue(key, settingsMap) : undefined,
    });
    cursor = index + match[0].length;
  }

  const tail = text.slice(cursor);
  // Ce qui reste ne peut contenir que des délimiteurs orphelins (`{{` ou `}}`).
  STRAY_DELIMITER.lastIndex = 0;
  let strayCursor = 0;
  for (const stray of tail.matchAll(STRAY_DELIMITER)) {
    pushText(tail.slice(strayCursor, stray.index ?? 0));
    segments.push({ kind: 'token', raw: stray[0], state: 'malformed' });
    strayCursor = (stray.index ?? 0) + stray[0].length;
  }
  pushText(tail.slice(strayCursor));

  return segments;
}
