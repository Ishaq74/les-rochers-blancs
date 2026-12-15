import { LOCALES, type Locale } from '@/core/catalogue';
import { getDeploymentConfig } from '@/core/deployment-config';
import { blogLoaders } from '@/modules/blog/loaders';
import {
  SITEMAP_CACHE_CONTROL,
  SITEMAP_CONTENT_TYPE,
  buildUrlSetXml,
  type SitemapEntry,
} from './sitemap-index.xml';

export const prerender = false;

/** Pages publiques identiques dans toutes les langues, sans le préfixe de locale. */
export const LOCALIZED_STATIC_PATHS = ['/', '/blog', '/gallery', '/legal'] as const;
const POST_PAGE_SIZE = 1000;

/**
 * Seam minimal : le sitemap ne dépend que de la lecture publique du blog.
 * Le chargeur admin (et `getPublishedPostBySlug`, qui incrémente les vues)
 * n'a aucun rôle ici.
 */
export interface SitemapBlogSource {
  listPublishedPosts(options: {
    locale: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: ReadonlyArray<{
      slug: string;
      updatedAt?: Date | string | null;
      publishedAt?: Date | string | null;
    }>;
    totalPages: number;
  }>;
  listCategories(locale: string): Promise<ReadonlyArray<{ slug: string }>>;
}

type SitemapPost = Awaited<ReturnType<SitemapBlogSource['listPublishedPosts']>>['items'][number];

function localizedPath(locale: Locale, suffix: string): string {
  return suffix === '/' ? `/${locale}/` : `/${locale}${suffix}`;
}

/** Toutes les URL indexables, une entrée par locale puis une entrée par contenu. */
export async function collectSitemapEntries(
  source: SitemapBlogSource,
  locales: readonly Locale[] = LOCALES,
): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];

  for (const locale of locales) {
    for (const suffix of LOCALIZED_STATIC_PATHS) {
      entries.push({ path: localizedPath(locale, suffix) });
    }

    const [categories, posts] = await Promise.all([
      source.listCategories(locale),
      (async () => {
        const collected: SitemapPost[] = [];
        let page = 1;
        // Pagination bornée par le domaine : on parcourt toutes les pages
        // publiées sans imposer de limite arbitraire au nombre d'articles.
        for (;;) {
          const result = await source.listPublishedPosts({ locale, page, limit: POST_PAGE_SIZE });
          collected.push(...result.items);
          if (result.items.length < POST_PAGE_SIZE || page >= result.totalPages) break;
          page += 1;
        }
        return collected;
      })(),
    ]);

    for (const category of categories) {
      if (category.slug) entries.push({ path: `/${locale}/blog/${category.slug}` });
    }
    for (const post of posts) {
      if (!post.slug) continue;
      entries.push({
        path: `/${locale}/blog/${post.slug}`,
        lastmod: post.updatedAt ?? post.publishedAt,
      });
    }
  }

  return entries;
}

export async function GET(): Promise<Response> {
  const { publicOrigin } = getDeploymentConfig();
  const entries = await collectSitemapEntries(blogLoaders);
  return new Response(buildUrlSetXml(publicOrigin, entries), {
    headers: {
      'Content-Type': SITEMAP_CONTENT_TYPE,
      'Cache-Control': SITEMAP_CACHE_CONTROL,
    },
  });
}
