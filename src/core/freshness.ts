export const FRESHNESS_SCOPES = ["theme", "site", "cms", "sections"] as const;
export type FreshnessScope = (typeof FRESHNESS_SCOPES)[number] | "all";

export interface FreshnessPolicy {
  read<T>(scope: Exclude<FreshnessScope, "all">, key: string, loader: () => Promise<T>): Promise<T>;
  declareChange(scope: FreshnessScope): void;
}

interface Entry {
  value: unknown;
  expiresAt: number;
  generation: number;
}

export function createFreshnessPolicy(options: {
  clock?: () => number;
  ttlMs?: number;
} = {}): FreshnessPolicy {
  const clock = options.clock ?? Date.now;
  const ttlMs = options.ttlMs ?? 60_000;
  const entries = new Map<string, Entry>();
  const generations = new Map<Exclude<FreshnessScope, "all">, number>();

  const generationOf = (scope: Exclude<FreshnessScope, "all">) => generations.get(scope) ?? 0;

  return {
    async read<T>(
      scope: Exclude<FreshnessScope, "all">,
      key: string,
      loader: () => Promise<T>,
    ) {
      const generation = generationOf(scope);
      const entry = entries.get(`${scope}:${key}`);
      if (entry && entry.generation === generation && clock() < entry.expiresAt) {
        return entry.value as T;
      }

      const value = await loader();
      entries.set(`${scope}:${key}`, { value, expiresAt: clock() + ttlMs, generation });
      return value;
    },

    declareChange(scope) {
      const scopes = scope === "all" ? FRESHNESS_SCOPES : [scope];
      for (const name of scopes) {
        generations.set(name, generationOf(name) + 1);
      }
    },
  };
}

export const freshness = createFreshnessPolicy();

/**
 * Read policies are scoped to the database instance so an injected test
 * database never observes values cached from another one. Production uses the
 * shared policy above, which admin actions invalidate through declareChange.
 */
const databasePolicies = new WeakMap<object, FreshnessPolicy>();

export function freshnessFor(database: object, defaultDatabase: object): FreshnessPolicy {
  if (database === defaultDatabase) return freshness;
  let policy = databasePolicies.get(database);
  if (!policy) {
    policy = createFreshnessPolicy();
    databasePolicies.set(database, policy);
  }
  return policy;
}

/** Routes backed by build-time / public files that never change at runtime. */
const IMMUTABLE_ASSET_PATH =
  /^\/(?:_astro|images|videos)\/|^\/(?:favicon\.ico|icon-[^/]+\.png)$/;

export type CacheDecision = 'immutable' | 'revalidate' | 'no-store';

/** Pure HTTP freshness decision, shared by the middleware and its tests. */
export function cacheDecisionFor(
  pathname: string,
  options: { isDev?: boolean; isPrivate?: boolean; status?: number } = {},
): CacheDecision {
  if (options.isPrivate || (options.status ?? 200) >= 400) return 'no-store';
  if (options.isDev) return 'revalidate';
  return IMMUTABLE_ASSET_PATH.test(pathname) ? 'immutable' : 'revalidate';
}

export function cacheControlFor(decision: CacheDecision): string {
  switch (decision) {
    case 'immutable': return 'public, max-age=31536000, immutable';
    case 'revalidate': return 'no-cache, must-revalidate';
    case 'no-store': return 'private, no-store';
  }
}
