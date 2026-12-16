import { z } from "zod";

export interface DeploymentConfig {
  publicOrigin: string;
  trustedOrigins: string[];
  ssl: false | "require";
  healthPath: string;
}

const DEV_ORIGINS = ["http://localhost:4321", "http://127.0.0.1:4321"];

function loadProjectEnv(env: NodeJS.ProcessEnv) {
  if (env !== process.env) return;
  try {
    process.loadEnvFile(".env");
  } catch {
    // In a container the environment is supplied directly; no .env file is present.
  }
}

/** Loopback hosts speak plain TCP even when NODE_ENV=production. */
function isLoopbackHost(hostname: string): boolean {
  // WHATWG URL brackets IPv6 literals (e.g. "[::1]").
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

/**
 * Resolve the Postgres TLS mode.
 *
 * Precedence:
 *   1. explicit `sslmode` query parameter in DATABASE_URL (most specific);
 *   2. explicit `PGSSLMODE` environment variable;
 *   3. otherwise default to disabled for loopback hosts and for the internal
 *      Docker `db` host, and require TLS for remote hosts in production only.
 */
export function resolveSsl(
  databaseUrl: string | undefined,
  nodeEnv: string | undefined,
  pgSslMode?: string | undefined,
): false | "require" {
  const parsed = z.string().min(1).safeParse(databaseUrl);
  if (!parsed.success) throw new Error("DATABASE_URL is required to resolve SSL mode");

  let url: URL;
  try {
    url = new URL(parsed.data);
  } catch {
    throw new Error("DATABASE_URL must be a valid absolute URL");
  }

  const urlMode = url.searchParams.get("sslmode")?.toLowerCase();
  const envMode = pgSslMode?.trim().toLowerCase() || undefined;
  const mode = urlMode ?? envMode;
  if (mode !== undefined) {
    if (mode === "disable") return false;
    if (mode === "require" || mode === "verify-ca" || mode === "verify-full") return "require";
    throw new Error(`Unknown SSL mode "${mode}" (set PGSSLMODE or the sslmode query parameter in DATABASE_URL)`);
  }

  if (url.hostname === "db" || isLoopbackHost(url.hostname)) return false;
  return nodeEnv === "production" ? "require" : false;
}

export function getDeploymentConfig(env: NodeJS.ProcessEnv = process.env): DeploymentConfig {
  loadProjectEnv(env);

  const candidate = z.string().trim().min(1).safeParse(env.SITE_URL ?? env.BETTER_AUTH_URL);
  if (!candidate.success) {
    throw new Error("SITE_URL must be set to the public origin (for example https://lesrochersblancs.fr)");
  }

  let url: URL;
  try {
    url = new URL(candidate.data);
  } catch {
    throw new Error("SITE_URL must be a valid absolute URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("SITE_URL must use http or https");
  }
  const isLocalHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (env.NODE_ENV === "production" && url.protocol !== "https:" && !isLocalHost) {
    throw new Error("SITE_URL must use https in production");
  }
  if (url.username || url.password) {
    throw new Error("SITE_URL must not contain credentials");
  }

  const publicOrigin = url.origin;
  const trustedOrigins = [publicOrigin];
  if (env.NODE_ENV !== "production") {
    for (const origin of DEV_ORIGINS) {
      if (!trustedOrigins.includes(origin)) trustedOrigins.push(origin);
    }
  }

  // Astro loads this module at config/build time — with NODE_ENV=production
  // during `astro build` — before any database URL is supplied (the Dockerfile
  // deliberately has no .env). No TLS decision is possible without the URL;
  // the DB layer still requires it to connect at runtime. Resolving it here
  // would make every image build fail, so defer entirely until the URL exists.
  const ssl: false | "require" = env.DATABASE_URL
    ? resolveSsl(env.DATABASE_URL, env.NODE_ENV, env.PGSSLMODE)
    : false;

  return {
    publicOrigin,
    trustedOrigins,
    ssl,
    healthPath: "/api/health",
  };
}
