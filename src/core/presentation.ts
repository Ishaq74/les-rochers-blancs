/**
 * "Mode de vue" resolution (ADR 0003).
 *
 * One owner for the storage keys, the allowed values, the fallbacks and the
 * toggle metadata (labels, icons, spacing) used by every public listing and
 * reader. The resolver is pure: a caller supplies a source that knows how to
 * read a stored string, and the module decides whether that string is
 * trustworthy. Cookies are the only storage used by declared presentations,
 * read at render time. Admin lists are server-rendered tables: their view
 * kinds, storage keys and toggle helpers were retired with the admin view
 * switches.
 */

export type PresentationKind =
  | 'blog-list'
  | 'services-list'
  | 'blog-reader'
  | 'services-reader';

export type PresentationStorage = 'cookie' | 'local';

/** Minimal read seam, so the resolver never touches a browser or a cookie jar. */
export interface StoredValueSource {
  read(key: string): string | undefined;
}

/** Une option de la bascule : valeur, clé de catalogue et icône. */
export interface PresentationOption<T extends string = string> {
  readonly value: T;
  readonly labelKey: string;
  readonly icon: string;
}

export interface PresentationPreference<T extends string = string> {
  readonly storageKey: string;
  readonly storage: PresentationStorage;
  /** Options in display order. Their values are the single source of `allowed`. */
  readonly options: ReadonlyArray<PresentationOption<T>>;
  readonly allowed: ReadonlyArray<T>;
  readonly fallback: T;
  /** Default spacing class of the toggle for this kind. */
  readonly spacing: string;
}

const VIEW_OPTIONS = {
  grid: { value: 'grid', labelKey: 'common.gridView', icon: 'mdi:view-grid' },
  horizontal: { value: 'horizontal', labelKey: 'common.listView', icon: 'mdi:view-headline' },
  list: { value: 'list', labelKey: 'common.listView', icon: 'mdi:view-headline' },
  standard: { value: 'standard', labelKey: 'common.standardView', icon: 'mdi:file-document-outline' },
  reader: { value: 'reader', labelKey: 'common.readerView', icon: 'mdi:book-open-outline' },
} as const;

function definePresentation<const T extends string>(
  storageKey: string,
  storage: PresentationStorage,
  options: ReadonlyArray<PresentationOption<T>>,
  fallback: T,
  spacing: string,
): PresentationPreference<T> {
  return {
    storageKey,
    storage,
    options,
    allowed: options.map((option) => option.value),
    fallback,
    spacing,
  };
}

export const PRESENTATIONS = {
  'blog-list': definePresentation(
    'blog-view', 'cookie', [VIEW_OPTIONS.grid, VIEW_OPTIONS.horizontal], 'grid', 'mt-6',
  ),
  'services-list': definePresentation(
    'services-view', 'cookie', [VIEW_OPTIONS.grid, VIEW_OPTIONS.list], 'grid', 'mt-6',
  ),
  'blog-reader': definePresentation(
    'blog-reader', 'cookie', [VIEW_OPTIONS.standard, VIEW_OPTIONS.reader], 'standard', 'mt-4',
  ),
  'services-reader': definePresentation(
    'services-reader', 'cookie', [VIEW_OPTIONS.standard, VIEW_OPTIONS.reader], 'standard', 'mt-4',
  ),
} satisfies Record<PresentationKind, PresentationPreference<string>>;

export type PresentationValue<K extends PresentationKind> =
  (typeof PRESENTATIONS)[K]['allowed'][number];

/** Pure: an arbitrary stored value never wins over the declared allow-list. */
export function resolveView<T extends string>(
  value: string | undefined | null,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** Pure: resolve one declared presentation from an injected storage source. */
export function resolvePresentation<K extends PresentationKind>(
  kind: K,
  source: StoredValueSource,
): PresentationValue<K> {
  const preference: PresentationPreference = PRESENTATIONS[kind];
  return resolveView(
    source.read(preference.storageKey),
    preference.allowed,
    preference.fallback,
  ) as PresentationValue<K>;
}

/** Adapter for public pages: Astro's request cookies. */
export function cookieSource(
  cookies: { get(name: string): { value?: string | undefined } | undefined },
): StoredValueSource {
  return { read: (key) => cookies.get(key)?.value };
}

/**
 * Web Storage adapter used by the shared toggle component. No declared
 * presentation uses local storage: admin lists are server-rendered tables.
 */
export function localStorageSource(
  storage?: { getItem(key: string): string | null } | null,
): StoredValueSource {
  return { read: (key) => storage?.getItem(key) ?? undefined };
}

/** Source for renderings where no stored preference is available. */
export const noStoredValue: StoredValueSource = { read: () => undefined };

/* ------------------------------------------------------------------------- *
 * Recherche temps réel (décision #48, ticket #60).
 *
 * Le registre de présentation possède aussi le protocole de recherche : une
 * seule description du endpoint, du délai de silence et des événements,
 * partagée par le formulaire public et le tableau d'administration. Aucune
 * logique de filtrage n'est dupliquée côté navigateur — seule la transition
 * d'état (requête/page) et l'appel du contrat JSON vivent ici.
 * ------------------------------------------------------------------------- */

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
