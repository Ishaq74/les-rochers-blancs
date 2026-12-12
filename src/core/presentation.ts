/**
 * "Mode de vue" resolution (ADR 0003).
 *
 * One owner for the storage keys, the allowed values, the fallbacks and the
 * toggle metadata (labels, icons, spacing) used by every listing and reader.
 * The resolver is pure: a caller supplies a source that knows how to read a
 * stored string, and the module decides whether that string is trustworthy.
 * Two adapters provide that seam — cookies for public pages (read at render
 * time) and Web Storage for admin pages (read in the browser, with no value at
 * render time).
 */

export type PresentationKind =
  | 'blog-list'
  | 'services-list'
  | 'blog-reader'
  | 'services-reader'
  | 'admin-blog'
  | 'admin-services';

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
  cards: { value: 'cards', labelKey: 'common.cardsView', icon: 'mdi:view-grid' },
  table: { value: 'table', labelKey: 'common.tableView', icon: 'mdi:table' },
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
  'admin-blog': definePresentation(
    'blog-admin-view', 'local', [VIEW_OPTIONS.cards, VIEW_OPTIONS.list, VIEW_OPTIONS.table], 'cards', '',
  ),
  'admin-services': definePresentation(
    'services-admin-view', 'local', [VIEW_OPTIONS.cards, VIEW_OPTIONS.list, VIEW_OPTIONS.table], 'cards', '',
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

/** Adapter for admin pages: Web Storage. Omit the storage on the server. */
export function localStorageSource(
  storage?: { getItem(key: string): string | null } | null,
): StoredValueSource {
  return { read: (key) => storage?.getItem(key) ?? undefined };
}

/** Source for renderings where no preference is available (SSR admin pages). */
export const noStoredValue: StoredValueSource = { read: () => undefined };

/**
 * Shared `view-change` bookkeeping for the admin listings. The helper owns the
 * current view and returns a renderer bound to it, so callers never keep a
 * `currentView` variable or listen to the event themselves.
 */
export function bindViewChange(
  key: string,
  initialView: string,
  render: (view: string) => void,
): () => void {
  let currentView = initialView;
  window.addEventListener('view-change', (event) => {
    const detail = (event as CustomEvent<{ key: string; value?: string }>).detail;
    if (!detail || detail.key !== key) return;
    if (detail.value) currentView = detail.value;
    render(currentView);
  });
  return () => render(currentView);
}

/**
 * Admin pages use `is:inline` scripts, where imports are not resolved. Inject
 * the one implementation above as a global instead of copying the handler.
 */
export const bindViewChangeScript = `window.bindViewChange = ${bindViewChange.toString()};`;
