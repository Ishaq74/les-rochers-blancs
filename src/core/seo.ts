import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/core/catalogue';
import { getDeploymentConfig } from '@/core/deployment-config';

// Un seul propriétaire pour l'URL publique, l'identité de l'organisation et
// l'enveloppe JSON-LD : les modules ne font qu'y fournir leurs champs métier.
export interface SeoContext {
  title: string;
  lang: string;
  /**
   * Conformer à PublicOrigin quand l'appelant l'a déjà lue. En son absence,
   * le module lit la source unique (getDeploymentConfig).
   */
  origin?: string;
}

export type JsonLd = Record<string, unknown>;

export const SITE_NAME = 'Les Rochers Blancs';

const OG_LOCALES: Record<Locale, string> = {
  fr: 'fr_FR',
  en: 'en_US',
  ar: 'ar_SA',
  zh: 'zh_CN',
};

const localePathPattern = new RegExp(`^/(${LOCALES.join('|')})(/|$)`);

export interface OrganizationIdentity {
  readonly '@type': 'Organization';
  readonly name: string;
}

/** L'identité organisationnelle partagée par tous les documents structurés. */
export function organizationIdentity(): OrganizationIdentity {
  return { '@type': 'Organization', name: SITE_NAME };
}

export function jsonLd(type: string, fields: Record<string, unknown>): JsonLd {
  return { '@context': 'https://schema.org', '@type': type, ...fields };
}

/** PublicOrigin, sans lecteur concurrent de la configuration. */
export function seoOrigin(context?: Pick<SeoContext, 'origin'>): string {
  if (context?.origin) return context.origin.replace(/\/+$/, '');
  return getDeploymentConfig().publicOrigin;
}

function normalizeLocale(lang: string): Locale {
  const base = lang.split('-')[0];
  return (LOCALES as readonly string[]).includes(base) ? (base as Locale) : DEFAULT_LOCALE;
}

/** Retire le préfixe de locale d'un chemin public. */
export function sitePathWithoutLocale(path: string): string {
  return path.replace(localePathPattern, '/');
}

/** Construit l'URL localisée d'une page du site, sans jamais la recomposer dans un module. */
export function sitePageUrl(path: string, context: Pick<SeoContext, 'lang' | 'origin'>): string {
  const origin = seoOrigin(context);
  const relative = sitePathWithoutLocale(path);
  if (relative === '/' || relative === '') return `${origin}/${normalizeLocale(context.lang)}/`;
  return `${origin}/${normalizeLocale(context.lang)}${relative}`;
}

export interface SiteSeoInput extends SeoContext {
  description: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  locales?: readonly Locale[];
}

export interface SiteSeo {
  title: string;
  description: string;
  canonicalUrl: string;
  hreflangs: ReadonlyArray<{ locale: Locale; href: string }>;
  xDefaultUrl: string;
  ogImageUrl: string;
  ogLocale: string;
  ogLocales: readonly string[];
  ogType: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  organization: OrganizationIdentity;
}

/** Toute la mécanique SEO d'une page : canonical, hreflang, og:url et image. */
export function buildSiteSeo(input: SiteSeoInput): SiteSeo {
  const origin = seoOrigin(input);
  const currentPath = input.canonicalPath ?? '/';
  const canonicalUrl = `${origin}${currentPath}`;
  const pathWithoutLang = sitePathWithoutLocale(currentPath);
  const locales = input.locales ?? LOCALES;
  const ogImage = input.ogImage ?? '/og-default.jpg';

  return {
    title: input.title,
    description: input.description,
    canonicalUrl,
    hreflangs: locales.map((locale) => ({
      locale,
      href: `${origin}/${locale}${pathWithoutLang === '/' ? '/' : pathWithoutLang}`,
    })),
    xDefaultUrl: `${origin}/${DEFAULT_LOCALE}/`,
    ogImageUrl: ogImage.startsWith('http') ? ogImage : `${origin}${ogImage}`,
    ogLocale: OG_LOCALES[normalizeLocale(input.lang)],
    ogLocales: locales.filter((locale) => locale !== normalizeLocale(input.lang)).map((locale) => OG_LOCALES[locale]),
    ogType: input.ogType ?? 'website',
    publishedTime: input.publishedTime,
    modifiedTime: input.modifiedTime,
    author: input.author,
    organization: organizationIdentity(),
  };
}

export interface ContentJsonLdSpec {
  /** Chemin public sans préfixe de locale, par exemple `/blog/mon-post`. */
  readonly path: string;
  readonly type: string;
  readonly fields: Record<string, unknown>;
  /** Clé recevant l'URL canonique ; `null` pour un document sans URL propre. */
  readonly urlKey?: string | null;
  /** Propriétés d'identité à renseigner avec l'organisation du site. */
  readonly identityKeys?: ReadonlyArray<'author' | 'publisher' | 'provider'>;
}

/** Enveloppe JSON-LD des contenus : les modules ne fournissent que les champs métier. */
export function contentJsonLd(context: SeoContext, spec: ContentJsonLdSpec): JsonLd {
  const identity = organizationIdentity();
  const identities: Record<string, OrganizationIdentity> = {};
  for (const key of spec.identityKeys ?? ['publisher']) identities[key] = identity;
  const urlKey = spec.urlKey === undefined ? 'url' : spec.urlKey;

  return jsonLd(spec.type, {
    ...spec.fields,
    ...(urlKey === null ? {} : { [urlKey]: sitePageUrl(spec.path, context) }),
    ...identities,
  });
}
