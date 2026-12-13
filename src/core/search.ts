/**
 * Recherche temps réel (décision #48, ticket #60).
 *
 * Un seul propriétaire pour le protocole de recherche : endpoint, délai de
 * silence, événements et contrat de pagination. Partagé par le formulaire
 * public, les tableaux d'administration et la route JSON. Aucune logique de
 * filtrage n'est dupliquée côté navigateur — seule la transition d'état
 * (requête/page) et l'appel du contrat JSON vivent ici.
 */

/** Surfaces dont le chargement est déjà possédé par un domaine. */
export const SEARCH_SURFACES = [
  'blog',
  'services',
  'admin-blog',
  'admin-services',
  'admin-comments',
] as const;

export type SearchSurface = (typeof SEARCH_SURFACES)[number];

export interface SearchBehaviour {
  /** Route JSON unique, partagée par le public et l'administration. */
  readonly endpoint: string;
  /** Silence avant la requête : une frappe n'envoie qu'une requête. */
  readonly debounceMs: number;
  readonly queryParam: string;
  readonly pageParam: string;
  readonly surfaceParam: string;
  /** Événement publiable par les deux composants, consommable par les listes. */
  readonly resultsEvent: string;
}

export const SEARCH_BEHAVIOUR: SearchBehaviour = {
  endpoint: '/api/search',
  debounceMs: 300,
  queryParam: 'q',
  pageParam: 'page',
  surfaceParam: 'surface',
  resultsEvent: 'live-search-results',
};

export function isSearchSurface(value: string | null | undefined): value is SearchSurface {
  return typeof value === 'string' && (SEARCH_SURFACES as readonly string[]).includes(value);
}

/**
 * Déduit la surface du chemin courant : `/fr/blog` → `blog`,
 * `/admin/blog` → `admin-blog`. Le préfixe de langue est ignoré sans être
 * dupliqué dans ce module (aucune dépendance vers le catalogue côté client).
 */
export function resolveSearchSurface(pathname: string): SearchSurface | undefined {
  const segments = pathname.split('/').filter(Boolean);
  if (segments[0] === 'admin') {
    const surface = `admin-${segments[1] ?? ''}`;
    return isSearchSurface(surface) ? surface : undefined;
  }
  for (const candidate of segments.slice(0, 2)) {
    if (isSearchSurface(candidate)) return candidate;
  }
  return undefined;
}

export interface SearchState {
  readonly query: string;
  readonly page: number;
}

export type SearchChange =
  | { readonly type: 'query'; readonly value: string }
  | { readonly type: 'page'; readonly value: number };

/** Une requête vide, trop longue ou invalide redevient la vue non filtrée. */
export function normalizeSearchQuery(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > 200 || /[\u0000-\u001f]/.test(trimmed) ? '' : trimmed;
}

export function normalizeSearchPage(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

/**
 * Contrat de pagination : changer la requête ramène à la page une, changer
 * de page conserve la requête. Les deux composants passent par cette fonction.
 */
export function applySearchChange(current: SearchState, change: SearchChange): SearchState {
  if (change.type === 'query') {
    return { query: normalizeSearchQuery(change.value), page: 1 };
  }
  return { query: current.query, page: normalizeSearchPage(change.value) };
}

export interface SearchUrlContext {
  surface: SearchSurface;
  basePath: string;
  locale?: string;
  /** Filtres déjà portés par l'URL (catégorie, publication, tri, statut…). */
  extraParams?: Readonly<Record<string, string>>;
}

export interface LiveSearchDeps extends SearchUrlContext {
  fetchJson: (url: string) => Promise<unknown>;
  replaceUrl: (url: string) => void;
  publish: (payload: unknown) => void;
}

function liveSearchParams(deps: SearchUrlContext, state: SearchState): URLSearchParams {
  const params = new URLSearchParams();
  params.set(SEARCH_BEHAVIOUR.queryParam, state.query);
  params.set(SEARCH_BEHAVIOUR.pageParam, String(state.page));
  params.set(SEARCH_BEHAVIOUR.surfaceParam, deps.surface);
  if (deps.locale) params.set('lang', deps.locale);
  for (const [key, value] of Object.entries(deps.extraParams ?? {})) {
    if (value) params.set(key, value);
  }
  return params;
}

export function searchApiUrl(deps: SearchUrlContext, state: SearchState): string {
  return `${SEARCH_BEHAVIOUR.endpoint}?${liveSearchParams(deps, state).toString()}`;
}

/** URL publiable : rechargeable et partageable, sans polluer l'historique. */
export function searchPageUrl(deps: SearchUrlContext, state: SearchState): string {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.page > 1) params.set('page', String(state.page));
  for (const [key, value] of Object.entries(deps.extraParams ?? {})) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${deps.basePath}?${query}` : deps.basePath;
}

export interface LiveSearchController {
  changeQuery(value: string): void;
  changePage(value: number): void;
  current(): SearchState;
}

/**
 * Contrôleur DOM-indépendant : le débounce, l'appel JSON, le replaceState et
 * la publication. Les composants ne font que fournir les adaptateurs DOM.
 */
export function createLiveSearchController(
  deps: LiveSearchDeps,
  initial: SearchState = { query: '', page: 1 },
): LiveSearchController {
  let state: SearchState = {
    query: normalizeSearchQuery(initial.query),
    page: normalizeSearchPage(initial.page),
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;

  const commit = async (next: SearchState) => {
    state = next;
    try {
      const payload = await deps.fetchJson(searchApiUrl(deps, next));
      deps.replaceUrl(searchPageUrl(deps, next));
      deps.publish(payload);
    } catch {
      // Une requête qui échoue ne détruit pas la vue SSR déjà rendue.
    }
  };

  return {
    changeQuery(value) {
      const next = applySearchChange(state, { type: 'query', value });
      state = next;
      if (timer) clearTimeout(timer);
      const token = ++generation;
      timer = setTimeout(() => {
        if (token === generation) void commit(next);
      }, SEARCH_BEHAVIOUR.debounceMs);
    },
    changePage(value) {
      if (timer) clearTimeout(timer);
      generation += 1;
      void commit(applySearchChange(state, { type: 'page', value }));
    },
    current() {
      return state;
    },
  };
}
