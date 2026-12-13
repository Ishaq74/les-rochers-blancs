import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applySearchChange,
  createLiveSearchController,
  resolveSearchSurface,
  searchApiUrl,
  searchPageUrl,
  type SearchUrlContext,
} from '@/core/search';
import {
  executeSearch,
  parseSearchInput,
  type PagedLike,
  type SearchDomainLoaders,
} from '@/core/search-contract';

interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
}

const posts: Post[] = Array.from({ length: 25 }, (_, index) => ({
  id: `post-${index + 1}`,
  slug: `alpha-${index + 1}`,
  title: `Alpha ${index + 1}`,
  excerpt: `Extrait ${index + 1}`,
}));

function paged<T>(items: T[], page: number, limit: number, total = items.length): PagedLike<T> {
  return { items, total, page, totalPages: Math.ceil(total / limit) };
}

function fakeLoaders(overrides: Partial<SearchDomainLoaders> = {}): SearchDomainLoaders {
  return {
    listPublishedPosts: vi.fn(async ({ page, limit, search }: {
      page: number;
      limit: number;
      search: string;
    }) => {
      const query = search.trim().toLowerCase();
      const matched = query
        ? posts.filter((post) => `${post.title} ${post.slug}`.toLowerCase().includes(query))
        : posts;
      const offset = (page - 1) * limit;
      return paged(matched.slice(offset, offset + limit), page, limit, matched.length);
    }),
    listPublicServicesPage: vi.fn(async (_locale: string, _search: string, page: number) => {
      const items = [{ id: 's1', slug: 'massage', name: 'Massage', description: 'Calme' }];
      return { items, meta: { total: 1, page, totalPages: 1 } };
    }),
    listAdminPosts: vi.fn(async ({ page, limit, search }: {
      page?: number;
      limit?: number;
      search?: string;
    }) => {
      const effectivePage = page ?? 1;
      const effectiveLimit = limit ?? 20;
      const query = search?.trim().toLowerCase() ?? '';
      const matched = query ? posts.filter((post) => post.title.toLowerCase().includes(query)) : posts;
      const offset = (effectivePage - 1) * effectiveLimit;
      return paged(matched.slice(offset, offset + effectiveLimit), effectivePage, effectiveLimit, matched.length);
    }),
    listAdminServices: vi.fn(async () => ({ items: [{ id: 's1', slug: 'massage', name: 'Massage' }] })),
    listAdminComments: vi.fn(async () => paged([], 1, 20)),
    ...overrides,
  };
}

const publicContext: SearchUrlContext = {
  surface: 'blog',
  basePath: '/fr/blog',
  locale: 'fr',
};

describe('recherche temps réel — contrat JSON', () => {
  afterEach(() => vi.useRealTimers());

  it('couvre tout le contenu, pas seulement la page courante', async () => {
    const loaders = fakeLoaders();

    const first = await executeSearch(
      parseSearchInput(new URLSearchParams('surface=blog&q=alpha&page=1')),
      loaders,
    );
    expect(first.pagination).toEqual({ total: 25, page: 1, totalPages: 2, pageSize: 20 });
    expect(first.items).toHaveLength(20);
    expect(first.items[0]).toMatchObject({ title: 'Alpha 1', slug: 'alpha-1' });

    const second = await executeSearch(
      parseSearchInput(new URLSearchParams('surface=blog&q=alpha&page=2')),
      loaders,
    );
    expect(second.pagination).toEqual({ total: 25, page: 2, totalPages: 2, pageSize: 20 });
    expect(second.items.map((item) => item.slug)).toEqual(['alpha-21', 'alpha-22', 'alpha-23', 'alpha-24', 'alpha-25']);
    expect(loaders.listPublishedPosts).toHaveBeenCalledWith(expect.objectContaining({ search: 'alpha', page: 2, limit: 20 }));
  });

  it('garde la requête quand la page change et revient à la page une quand la requête change', async () => {
    const loaders = fakeLoaders();
    const state = { query: 'alpha', page: 3 };

    expect(applySearchChange(state, { type: 'query', value: '  beta  ' })).toEqual({ query: 'beta', page: 1 });
    expect(applySearchChange(state, { type: 'page', value: 2 })).toEqual({ query: 'alpha', page: 2 });

    await executeSearch(parseSearchInput(new URLSearchParams('surface=blog&q=alpha&page=2')), loaders);
    expect(loaders.listPublishedPosts).toHaveBeenCalledWith(expect.objectContaining({ search: 'alpha', page: 2 }));

    expect(searchPageUrl(publicContext, { query: 'alpha', page: 2 })).toBe('/fr/blog?q=alpha&page=2');
    expect(searchPageUrl(publicContext, { query: 'beta', page: 1 })).toBe('/fr/blog?q=beta');
  });

  it('dégrade une requête vide ou invalide vers la vue non filtrée', async () => {
    const loaders = fakeLoaders();
    for (const raw of ['', '   ', '\u0000', 'a'.repeat(201)]) {
      const input = parseSearchInput(new URLSearchParams(`surface=blog&q=${encodeURIComponent(raw)}&page=zzz`));
      expect(input.query).toBe('');
      expect(input.page).toBe(1);
      const payload = await executeSearch(input, loaders);
      expect(payload.pagination).toMatchObject({ total: 25, page: 1 });
      expect(payload.items).toHaveLength(20);
    }
    expect(loaders.listPublishedPosts).toHaveBeenCalledWith(expect.objectContaining({ search: '', page: 1 }));

    const unknown = await executeSearch(
      parseSearchInput(new URLSearchParams('surface=inconnue&q=alpha')),
      loaders,
    );
    expect(unknown.items).toEqual([]);
    expect(unknown.surface).toBeNull();
  });

  it('ne laisse sortir aucun champ privé des surfaces publiques, y compris imbriqué', async () => {
    const loaders = fakeLoaders({
      listPublishedPosts: vi.fn(async ({ page, limit }: { page: number; limit: number }) => paged([{
        id: 'p1',
        slug: 'alpha-1',
        title: 'Alpha 1',
        excerpt: 'Extrait',
        author: { id: 'u1', name: 'Auteur', email: 'auteur@example.test' },
      }], page, limit, 1)),
    });

    const blog = await executeSearch(
      parseSearchInput(new URLSearchParams('surface=blog&q=alpha')),
      loaders,
    );
    const blogJson = JSON.stringify(blog);
    expect(blogJson).not.toContain('auteur@example.test');
    expect(Object.keys(blog.items[0])).toContain('title');
    expect(blog.items[0].author).toEqual({ id: 'u1', name: 'Auteur' });
  });

  it('conserve les champs rendus par la table admin des commentaires (email)', async () => {
    const loaders = fakeLoaders({
      listAdminComments: vi.fn(async () => paged([{
        id: 'c1',
        authorName: 'Camille',
        authorEmail: 'camille@example.test',
        content: 'Un commentaire',
        moderationState: 'pending',
        postSlug: 'alpha-1',
        internalNote: 'à modérer',
      }], 1, 20)),
    });

    const comments = await executeSearch(
      parseSearchInput(new URLSearchParams('surface=admin-comments&q=commentaire')),
      loaders,
    );
    expect(Object.keys(comments.items[0])).toContain('email');
    expect(comments.items[0].email).toBe('camille@example.test');

    // Les champs non rendus par la table restent filtrés, même sur une surface admin.
    const commentJson = JSON.stringify(comments);
    expect(commentJson).not.toContain('authorEmail');
    expect(commentJson).not.toContain('moderationState');
    expect(commentJson).not.toContain('internalNote');
  });

  it('débounce la frappe, met l’URL à jour par remplacement et conserve la page', async () => {
    vi.useFakeTimers();
    const fetchJson = vi.fn(async () => ({ items: [], pagination: { total: 0, page: 1, totalPages: 0 } }));
    const replaceUrl = vi.fn();
    const publish = vi.fn();
    const controller = createLiveSearchController(
      { ...publicContext, fetchJson, replaceUrl, publish },
      { query: '', page: 1 },
    );

    controller.changeQuery('al');
    controller.changeQuery('alpha');
    expect(fetchJson).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    expect(fetchJson).toHaveBeenCalledTimes(1);
    expect(fetchJson).toHaveBeenCalledWith(searchApiUrl(publicContext, { query: 'alpha', page: 1 }));
    expect(replaceUrl).toHaveBeenCalledWith('/fr/blog?q=alpha');
    expect(publish).toHaveBeenCalledTimes(1);

    controller.changePage(2);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchJson).toHaveBeenCalledTimes(2);
    expect(fetchJson).toHaveBeenLastCalledWith(searchApiUrl(publicContext, { query: 'alpha', page: 2 }));
    expect(replaceUrl).toHaveBeenLastCalledWith('/fr/blog?q=alpha&page=2');
  });

  it('résout la surface depuis le chemin public ou admin', () => {
    expect(resolveSearchSurface('/fr/blog')).toBe('blog');
    expect(resolveSearchSurface('/en/services')).toBe('services');
    expect(resolveSearchSurface('/admin/blog')).toBe('admin-blog');
    expect(resolveSearchSurface('/admin/services')).toBe('admin-services');
    expect(resolveSearchSurface('/admin/inconnu')).toBeUndefined();
  });
});
