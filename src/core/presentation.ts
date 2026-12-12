/**
 * "Mode de vue" resolution (ADR 0003).
 *
 * One owner for the storage keys, the allowed values and the fallback used by
 * every listing and reader. The resolver is pure: a caller supplies a source
 * that knows how to read a stored string, and the module decides whether that
 * string is trustworthy. Two adapters provide that seam — cookies for public
 * pages (read at render time) and Web Storage for admin pages (read in the
 * browser, with no value at render time).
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

export interface PresentationPreference<T extends string = string> {
  readonly storageKey: string;
  readonly storage: PresentationStorage;
  readonly allowed: readonly T[];
  readonly fallback: T;
}

export const PRESENTATIONS = {
  'blog-list': {
    storageKey: 'blog-view',
    storage: 'cookie',
    allowed: ['grid', 'horizontal'],
    fallback: 'grid',
  },
  'services-list': {
    storageKey: 'services-view',
    storage: 'cookie',
    allowed: ['grid', 'list'],
    fallback: 'grid',
  },
  'blog-reader': {
    storageKey: 'blog-reader',
    storage: 'cookie',
    allowed: ['standard', 'reader'],
    fallback: 'standard',
  },
  'services-reader': {
    storageKey: 'services-reader',
    storage: 'cookie',
    allowed: ['standard', 'reader'],
    fallback: 'standard',
  },
  'admin-blog': {
    storageKey: 'blog-admin-view',
    storage: 'local',
    allowed: ['cards', 'list', 'table'],
    fallback: 'cards',
  },
  'admin-services': {
    storageKey: 'services-admin-view',
    storage: 'local',
    allowed: ['cards', 'list', 'table'],
    fallback: 'cards',
  },
} as const satisfies Record<PresentationKind, PresentationPreference<string>>;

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
