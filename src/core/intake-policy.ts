import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";

export const INTAKE_SCOPES = ["login", "contact", "comment", "review"] as const;
export type IntakeScope = (typeof INTAKE_SCOPES)[number];

export interface CounterStore {
  hit(key: string, now: number, windowMs: number): number | Promise<number>;
}

export interface ThrottleResult {
  allowed: boolean;
  retryAfterMs: number;
}

const LIMITS: Record<IntakeScope, { windowMs: number; max: number }> = {
  login: { windowMs: 15 * 60 * 1000, max: 10 },
  contact: { windowMs: 60 * 60 * 1000, max: 5 },
  comment: { windowMs: 60 * 60 * 1000, max: 5 },
  review: { windowMs: 60 * 60 * 1000, max: 5 },
};

const TARGETS: Record<IntakeScope, string> = {
  login: "/api/auth/sign-in/email",
  contact: "/_actions/sendContact",
  comment: "/_actions/submitComment",
  review: "/_actions/submitReview",
};

export function createMemoryCounterStore(): CounterStore {
  const entries = new Map<string, { count: number; resetAt: number }>();
  return {
    hit(key, now, windowMs) {
      const entry = entries.get(key);
      if (!entry || now >= entry.resetAt) {
        entries.set(key, { count: 1, resetAt: now + windowMs });
        return 1;
      }
      entry.count += 1;
      return entry.count;
    },
  };
}

export function createPostgresCounterStore(
  execute: (query: SQL) => Promise<unknown[]> = (query) => db.execute(query) as Promise<unknown[]>,
): CounterStore {
  return {
    async hit(key, now, windowMs) {
      const nowAt = new Date(now).toISOString();
      const resetAt = new Date(now + windowMs).toISOString();
      const rows = await execute(sql`
        INSERT INTO rate_limit_counters (key, count, reset_at)
        VALUES (${key}, 1, ${resetAt})
        ON CONFLICT (key) DO UPDATE SET
          count = CASE WHEN rate_limit_counters.reset_at <= ${nowAt}
            THEN 1 ELSE rate_limit_counters.count + 1 END,
          reset_at = CASE WHEN rate_limit_counters.reset_at <= ${nowAt}
            THEN ${resetAt} ELSE rate_limit_counters.reset_at END
        RETURNING count
      `);
      const row = rows[0] as { count: number | string } | undefined;
      return Number(row?.count ?? 1);
    },
  };
}

export interface IntakePolicy {
  clientIp(headers: Headers): string;
  isHoneypot(value: string | undefined | null): boolean;
  throttle(scope: IntakeScope, identity: string): Promise<ThrottleResult>;
}

export function createIntakePolicy(
  options: { clock?: () => number; store?: CounterStore } = {},
): IntakePolicy {
  const clock = options.clock ?? Date.now;
  const store = options.store ?? createPostgresCounterStore();

  return {
    clientIp(headers) {
      const forwarded = headers.get("x-forwarded-for");
      if (forwarded) {
        const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
        const last = parts.at(-1);
        if (last) return last;
      }
      return headers.get("x-real-ip")?.trim() || "unknown";
    },

    isHoneypot(value) {
      return Boolean(value && value.trim().length > 0);
    },

    async throttle(scope, identity) {
      const { windowMs, max } = LIMITS[scope];
      const count = await store.hit(`${scope}:${identity}`, clock(), windowMs);
      return { allowed: count <= max, retryAfterMs: windowMs };
    },
  };
}

export function scopeForPath(path: string): IntakeScope | null {
  for (const scope of INTAKE_SCOPES) {
    if (path === TARGETS[scope]) return scope;
  }
  return null;
}

export const intake = createIntakePolicy({
  store:
    process.env.NODE_ENV === "production"
      ? createPostgresCounterStore()
      : createMemoryCounterStore(),
});
