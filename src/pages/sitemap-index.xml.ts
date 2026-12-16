import { LOCALES, type Locale } from '@/core/catalogue';
import { getDeploymentConfig } from '@/core/deployment-config';

// Ces routes sont SSR : l'origine vient du propriétaire unique (SITE_URL),
// jamais de Astro.site ou d'une valeur codée en dur. Le contenu dépend de la
// base (articles publiés), donc les réponses doivent toujours être revalidées.
export const SITEMAP_CONTENT_TYPE = 'application/xml; charset=utf-8';
export const SITEMAP_CACHE_CONTROL = 'public, max-age=0, must-revalidate';
export const SITEMAP_0_PATH = '/sitemap-0.xml';

export interface SitemapEntry {
  /** Chemin public avec préfixe de locale, par exemple `/fr/blog`. */
  path: string;
  /** Date W3C (ISO 8601) ou valeur convertissable. */
  lastmod?: string | Date | null;
}

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => XML_ESCAPES[character] ?? character);
}

/** Compose une URL absolue sans jamais doubler le slash ni laisser d'origine vide. */
export function sitemapUrl(origin: string, path: string): string {
  const base = origin.replace(/\/+$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}

/**
 * Convertit une date de domaine en date W3C valide ; les valeurs invalides
 * sont omises plutôt que de produire un `<lastmod>` cassé.
 */
export function normalizeLastmod(value: SitemapEntry['lastmod']): string | undefined {
  if (value == null || value === '') return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

/**
 * Replacing the leading locale segment gives each alternate its own localized
 * URL (`/fr/blog` -> `/en/blog`). A path without a recognized locale prefix is
 * prefixed with the target locale instead of being silently reused.
 * Duplicate slashes are collapsed so two spellings never produce two entries.
 */
export function localizedPathForLocale(path: string, locale: Locale): string {
  const normalized = `/${path.trim().replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`;
  if (normalized === '/') return `/${locale}/`;
  const segments = normalized.split('/');
  if (LOCALES.includes(segments[1] as Locale)) {
    segments[1] = locale;
    return segments.join('/');
  }
  return `/${locale}${normalized}`;
}

function urlBlock(
  origin: string,
  path: string,
  locales: readonly Locale[],
  lastmod?: SitemapEntry['lastmod'],
): string {
  const lines = [`    <loc>${escapeXml(sitemapUrl(origin, path))}</loc>`];
  const alternates = new Set<string>();
  for (const locale of locales) {
    const href = sitemapUrl(origin, localizedPathForLocale(path, locale));
    const link = `    <xhtml:link rel="alternate" hreflang="${escapeXml(locale)}" href="${escapeXml(href)}" />`;
    if (alternates.has(link)) continue;
    alternates.add(link);
    lines.push(link);
  }
  const date = normalizeLastmod(lastmod);
  if (date) lines.push(`    <lastmod>${escapeXml(date)}</lastmod>`);
  return `  <url>\n${lines.join('\n')}\n  </url>`;
}

export function buildSitemapIndexXml(
  origin: string,
  paths: readonly string[] = [SITEMAP_0_PATH],
): string {
  const blocks = paths.map(
    (path) => `  <sitemap>\n    <loc>${escapeXml(sitemapUrl(origin, path))}</loc>\n  </sitemap>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...blocks,
    '</sitemapindex>',
    '',
  ].join('\n');
}

/** Une entrée par URL localisée, avec les alternates fr/en/ar/zh. */
export function buildUrlSetXml(
  origin: string,
  entries: readonly SitemapEntry[],
  locales: readonly Locale[] = LOCALES,
): string {
  const seen = new Set<string>();
  const blocks: string[] = [];
  for (const entry of entries) {
    if (!entry.path || seen.has(entry.path)) continue;
    seen.add(entry.path);
    blocks.push(urlBlock(origin, entry.path, locales, entry.lastmod));
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...blocks,
    '</urlset>',
    '',
  ].join('\n');
}

export const prerender = false;

export function GET(): Response {
  const { publicOrigin } = getDeploymentConfig();
  return new Response(buildSitemapIndexXml(publicOrigin), {
    headers: {
      'Content-Type': SITEMAP_CONTENT_TYPE,
      'Cache-Control': SITEMAP_CACHE_CONTROL,
    },
  });
}
