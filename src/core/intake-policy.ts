import { isIP } from "node:net";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";

export const INTAKE_SCOPES = [
  "login",
  "signUp",
  "passwordReset",
  "verificationEmail",
  "contact",
  "comment",
  "review",
] as const;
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
  // Account-takeover and mailbox-flood endpoints get their own conservative
  // buckets, separate from the login and public-content scopes.
  signUp: { windowMs: 15 * 60 * 1000, max: 3 },
  passwordReset: { windowMs: 15 * 60 * 1000, max: 3 },
  verificationEmail: { windowMs: 15 * 60 * 1000, max: 3 },
  contact: { windowMs: 60 * 60 * 1000, max: 5 },
  comment: { windowMs: 60 * 60 * 1000, max: 5 },
  review: { windowMs: 60 * 60 * 1000, max: 5 },
};

const TARGETS: Record<IntakeScope, string> = {
  login: "/api/auth/sign-in/email",
  signUp: "/api/auth/sign-up/email",
  passwordReset: "/api/auth/request-password-reset",
  verificationEmail: "/api/auth/send-verification-email",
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

function normalizeAddress(value: string | null | undefined): string {
  const address = (value ?? "").trim().toLowerCase();
  if (!address) return "";
  if (address.startsWith("::ffff:")) return address.slice(7);
  if (address === "::1") return "127.0.0.1";
  return address;
}

export type ClientAddressMode = "proxy" | "render" | "vercel";

/**
 * Managed adapters provide a sanitised client address without knowing the
 * ingress proxy's dynamic IP. An explicit allowlist always takes precedence.
 */
export function resolveClientAddressMode(env: NodeJS.ProcessEnv = process.env): ClientAddressMode {
  if ((env.TRUSTED_PROXY_IPS ?? env.TRUSTED_PROXIES ?? "").trim()) return "proxy";
  if (env.VERCEL === "1") return "vercel";
  if (env.RENDER === "true") return "render";
  return "proxy";
}

/**
 * Forwarding headers are trusted only from an explicit, comma-separated
 * proxy allowlist. Local development trusts loopback by default. Generic
 * production hosts must name their proxies; Render and Vercel use their
 * sanitised platform address instead (see resolveClientAddressMode).
 */
export function resolveTrustedProxies(env: NodeJS.ProcessEnv = process.env): readonly string[] {
  const raw = env.TRUSTED_PROXY_IPS ?? env.TRUSTED_PROXIES ?? "";
  const proxies = raw.split(",").map((part) => normalizeAddress(part)).filter(Boolean);
  if (proxies.length === 0) {
    if (env.NODE_ENV === "production") {
      if (resolveClientAddressMode(env) !== "proxy") return [];
      throw new Error(
        "TRUSTED_PROXY_IPS (or TRUSTED_PROXIES) is required in production. "
        + "Set it to a comma-separated allowlist of reverse proxy IPs (for example, Caddy) "
        + "so rate limiting can identify the real client; X-Forwarded-For is not trusted automatically.",
      );
    }
    return ["127.0.0.1"];
  }
  const invalid = proxies.find((proxy) => isIP(proxy) === 0);
  if (invalid) throw new Error(`invalid trusted proxy IP: ${invalid}`);
  return proxies;
}

export interface IntakePolicy {
  /**
   * `clientAddress` comes from Astro (the socket peer), never from a header.
   * Forwarding headers are consulted only when that peer is a trusted proxy.
   */
  clientIp(clientAddress: string | Headers | null | undefined, headers?: Headers): string;
  isHoneypot(value: string | undefined | null): boolean;
  throttle(scope: IntakeScope, identity: string): Promise<ThrottleResult>;
}

export function createIntakePolicy(
  options: {
    clock?: () => number;
    store?: CounterStore;
    trustedProxies?: readonly string[];
    clientAddressMode?: ClientAddressMode;
    /** Auth account endpoints are strictly throttled in production; local QA may sign up many times. */
    authMax?: number;
  } = {},
): IntakePolicy {
  const clock = options.clock ?? Date.now;
  const store = options.store ?? createPostgresCounterStore();
  const trustedProxies = (options.trustedProxies ?? []).map(normalizeAddress).filter(Boolean);
  const clientAddressMode = options.clientAddressMode ?? "proxy";
  const authMax = options.authMax ?? (process.env.NODE_ENV === 'production' ? 3 : 100);

  return {
    clientIp(clientAddress, headers) {
      // Tolerate the old call shape, but never let headers become the identity
      // on their own: no socket address means no trusted proxy.
      if (clientAddress instanceof Headers) {
        headers = clientAddress;
        clientAddress = undefined;
      }
      const socket = normalizeAddress(typeof clientAddress === "string" ? clientAddress : undefined);
      // Vercel's adapter derives clientAddress from its sanitised request
      // headers. Render's public ingress passes through Cloudflare, whose
      // single-value CF-Connecting-IP avoids caller-supplied XFF chains.
      if (clientAddressMode === "vercel") return socket || "unknown";
      if (clientAddressMode === "render") {
        const connectingAddress = normalizeAddress(headers?.get("cf-connecting-ip"));
        return isIP(connectingAddress) !== 0 ? connectingAddress : socket || "unknown";
      }

      const fromTrustedProxy = Boolean(socket) && trustedProxies.includes(socket);
      if (!fromTrustedProxy) return socket || "unknown";

      const forwarded = headers?.get("x-forwarded-for");
      if (forwarded) {
        const parts = forwarded.split(",").map(normalizeAddress).filter(Boolean);
        // The right-most address was appended by the closest proxy. Walk
        // leftwards over any further trusted proxies to find the real client.
        for (let index = parts.length - 1; index >= 0; index -= 1) {
          if (!trustedProxies.includes(parts[index])) return parts[index];
        }
      }
      const realIp = normalizeAddress(headers?.get("x-real-ip"));
      if (realIp && !trustedProxies.includes(realIp)) return realIp;
      return socket || "unknown";
    },

    isHoneypot(value) {
      return Boolean(value && value.trim().length > 0);
    },

    async throttle(scope, identity) {
      const { windowMs, max } = LIMITS[scope];
      const isAuthAccountEndpoint =
        scope === 'signUp' || scope === 'passwordReset' || scope === 'verificationEmail';
      const effectiveMax = isAuthAccountEndpoint ? authMax : max;
      const count = await store.hit(`${scope}:${identity}`, clock(), windowMs);
      return { allowed: count <= effectiveMax, retryAfterMs: windowMs };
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
  trustedProxies: resolveTrustedProxies(),
  clientAddressMode: resolveClientAddressMode(),
});
