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
