/**
 * Contrat JSON de la recherche temps réel (décision #48, ticket #60).
 *
 * Une seule route (`/api/search`) reçoit `q`, `page` et `surface`. Elle
 * délèguent le filtrage, le tri, les traductions et les totaux aux mêmes
 * loaders de domaine que les pages SSR : aucun filtre n'est réécrit ici.
 * La réponse est une projection publique des éléments — aucun champ privé
 * (email, modération, identifiants de session…) ne sort du seam.
 */
import { commentTable, postTable } from '@/modules/blog/admin/columns';
import { blogLoaders } from '@/modules/blog/loaders';
import { serviceTable } from '@/modules/services/admin/columns';
import { servicesLoaders } from '@/modules/services/loaders';
import {
  SEARCH_BEHAVIOUR,
  isSearchSurface,
  normalizeSearchPage,
  normalizeSearchQuery,
  type SearchSurface,
} from '@/core/presentation';

export interface PagedLike<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface SearchInput {
  surface: SearchSurface | null;
  query: string;
  page: number;
  lang: string;
  category: string;
  published: '' | 'true' | 'false';
  sort: string;
  status: string;
}

export interface SearchPagination {
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
}

export interface SearchPayload {
  surface: SearchSurface | null;
  query: string;
  page: number;
  items: Array<Record<string, unknown>>;
  pagination: SearchPagination;
}

/** Seam injectable : les tests fournissent les mêmes formes que les loaders. */
export interface SearchDomainLoaders {
  listPublishedPosts(args: {
    locale: string;
    page: number;
    limit: number;
    search: string;
    categorySlug?: string;
  }): Promise<PagedLike<Record<string, unknown>>>;
  listPublicServicesPage(
    locale: string,
    search: string,
    page: number,
  ): Promise<{
    items: Array<Record<string, unknown>>;
    meta: { total: number; page: number; totalPages: number };
  }>;
  listAdminPosts(args: {
    page?: number;
    limit?: number;
    search?: string;
    publishedOnly?: boolean;
    categoryId?: string;
  }): Promise<PagedLike<Record<string, unknown>>>;
  listAdminServices(args: {
    search?: string;
    sortOrder?: string;
  }): Promise<{ items: Array<Record<string, unknown>> }>;
  listAdminComments(args: {
    page?: number;
    search?: string;
    status?: string;
    limit?: number;
  }): Promise<PagedLike<Record<string, unknown>>>;
}

/** Les adaptateurs par défaut appellent exactement les loaders des pages SSR. */
export const domainLoaders: SearchDomainLoaders = {
  listPublishedPosts: (args) =>
    blogLoaders.listPublishedPosts(args) as unknown as Promise<PagedLike<Record<string, unknown>>>,
  listPublicServicesPage: (locale, search, page) =>
    servicesLoaders.listPublicServicesPage(locale, search, page) as unknown as Promise<{
      items: Array<Record<string, unknown>>;
      meta: { total: number; page: number; totalPages: number };
    }>,
  listAdminPosts: (args) =>
    blogLoaders.listAdminPosts(args) as unknown as Promise<PagedLike<Record<string, unknown>>>,
  listAdminServices: (args) =>
    servicesLoaders.listAdminServices(args) as unknown as Promise<{
      items: Array<Record<string, unknown>>;
    }>,
  listAdminComments: (args) =>
    blogLoaders.listAdminComments(args) as unknown as Promise<PagedLike<Record<string, unknown>>>,
};

export function parseSearchInput(params: URLSearchParams): SearchInput {
  const rawSurface = params.get(SEARCH_BEHAVIOUR.surfaceParam) ?? '';
  const rawPublished = params.get('published') ?? '';
  return {
    surface: isSearchSurface(rawSurface) ? rawSurface : null,
    query: normalizeSearchQuery(params.get(SEARCH_BEHAVIOUR.queryParam)),
    page: normalizeSearchPage(params.get(SEARCH_BEHAVIOUR.pageParam)),
    lang: (params.get('lang') ?? 'fr').trim() || 'fr',
    category: (params.get('category') ?? '').trim(),
    published: rawPublished === 'true' || rawPublished === 'false' ? rawPublished : '',
    sort: (params.get('sort') ?? '').trim(),
    status: (params.get('status') ?? '').trim(),
  };
}

const PRIVATE_KEY = /(?:email|moderation|password|passwd|secret|token|session|cookie|userId)/i;

/** Projection récursive : les clés privées disparaissent, même imbriquées. */
export function stripPrivate(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripPrivate);
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (PRIVATE_KEY.test(key)) continue;
      result[key] = stripPrivate(nested);
    }
    return result;
  }
  return value;
}

function publicItem(item: Record<string, unknown>, fields: readonly string[]) {
  const picked: Record<string, unknown> = {};
  for (const field of fields) {
    if (item[field] !== undefined) picked[field] = item[field];
  }
  return stripPrivate(picked) as Record<string, unknown>;
}

const BLOG_FIELDS = [
  'id', 'slug', 'title', 'excerpt', 'imageUrl', 'publishedAt',
  'categories', 'author', 'commentsCount', 'rating', 'reviewCount',
] as const;

const SERVICE_FIELDS = [
  'id', 'slug', 'name', 'description', 'imageUrl', 'icon', 'sortOrder',
  'metaTitle', 'metaDescription', 'ratingAverage', 'ratingCount',
] as const;

interface RowDescriptor {
  formatRow: (item: unknown, context: { lang: string; result: unknown }) => Record<string, string>;
}

function adminRows(
  descriptor: unknown,
  items: ReadonlyArray<Record<string, unknown>>,
  result: unknown,
  lang: string,
): Array<Record<string, unknown>> {
  // Le formateur de cellules est celui du module : le rendu JSON et le rendu
  // SSR partagent exactement la même projection.
  const format = descriptor as unknown as RowDescriptor;
  return items.map((item) =>
    stripPrivate(format.formatRow(item, { lang, result })) as Record<string, unknown>,
  );
}

function paginationOf(result: PagedLike<unknown>, pageSize: number): SearchPagination {
  return {
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    pageSize,
  };
}

function emptyPayload(input: SearchInput): SearchPayload {
  return {
    surface: input.surface,
    query: input.query,
    page: 1,
    items: [],
    pagination: { total: 0, page: 1, totalPages: 0, pageSize: 20 },
  };
}

export async function executeSearch(
  input: SearchInput,
  loaders: SearchDomainLoaders = domainLoaders,
): Promise<SearchPayload> {
  // Surface inconnue ou requête invalide : vue non filtrée, sans erreur.
  if (!input.surface) return emptyPayload(input);

  const query = input.query;
  const lang = input.lang;

  switch (input.surface) {
    case 'blog': {
      const result = await loaders.listPublishedPosts({
        locale: lang,
        page: input.page,
        limit: 20,
        search: query,
        categorySlug: input.category || undefined,
      });
      return {
        surface: input.surface,
        query,
        page: result.page,
        items: result.items.map((item) => publicItem(item, BLOG_FIELDS)),
        pagination: paginationOf(result, 20),
      };
    }
    case 'services': {
      const result = await loaders.listPublicServicesPage(lang, query, input.page);
      return {
        surface: input.surface,
        query,
        page: result.meta.page,
        items: result.items.map((item) => publicItem(item, SERVICE_FIELDS)),
        pagination: {
          total: result.meta.total,
          page: result.meta.page,
          totalPages: result.meta.totalPages,
          pageSize: 9,
        },
      };
    }
    case 'admin-blog': {
      const result = await loaders.listAdminPosts({
        page: input.page,
        limit: 20,
        search: query,
        publishedOnly: input.published === '' ? undefined : input.published === 'true',
        categoryId: input.category || undefined,
      });
      return {
        surface: input.surface,
        query,
        page: result.page,
        items: adminRows(postTable, result.items, result, lang),
        pagination: paginationOf(result, 20),
      };
    }
    case 'admin-services': {
      // Le loader d'administration des prestations n'est pas paginé : la page
      // SSR en fait une seule vue, le contrat conserve donc le même total.
      const result = await loaders.listAdminServices({
        search: query,
        sortOrder: input.sort || undefined,
      });
      const rows = adminRows(serviceTable, result.items, result, lang);
      return {
        surface: input.surface,
        query,
        page: 1,
        items: rows,
        pagination: {
          total: rows.length,
          page: 1,
          totalPages: rows.length > 0 ? 1 : 0,
          pageSize: rows.length || 1,
        },
      };
    }
    case 'admin-comments': {
      const result = await loaders.listAdminComments({
        page: input.page,
        limit: 20,
        search: query,
        status: input.status || undefined,
      });
      return {
        surface: input.surface,
        query,
        page: result.page,
        items: adminRows(commentTable, result.items, result, lang),
        pagination: paginationOf(result, 20),
      };
    }
  }
}
