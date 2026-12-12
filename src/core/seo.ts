// Les valeurs partagées par tous les builders JSON-LD.
export interface SeoContext {
  title: string;
  lang: string;
  origin: string;
}

export type JsonLd = Record<string, unknown>;

export function jsonLd(type: string, fields: Record<string, unknown>): JsonLd {
  return { '@context': 'https://schema.org', '@type': type, ...fields };
}
