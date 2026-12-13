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

export type PresentationStorage = 'cookie';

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

/** Source for renderings where no stored preference is available. */
export const noStoredValue: StoredValueSource = { read: () => undefined };

