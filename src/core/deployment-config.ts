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

export function resolveSsl(databaseUrl: string | undefined, nodeEnv: string | undefined): false | "require" {
  const parsed = z.string().min(1).safeParse(databaseUrl);
  if (!parsed.success) throw new Error("DATABASE_URL is required to resolve SSL mode");

  let url: URL;
  try {
    url = new URL(parsed.data);
  } catch {
    throw new Error("DATABASE_URL must be a valid absolute URL");
  }

  const mode = url.searchParams.get("sslmode")?.toLowerCase();
  if (mode === "disable") return false;
  if (mode === "require" || mode === "verify-ca" || mode === "verify-full") return "require";
  if (mode !== null && mode !== undefined) throw new Error(`Unknown sslmode "${mode}"`);

  if (url.hostname === "db") return false;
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

  return {
    publicOrigin,
    trustedOrigins,
    ssl: resolveSsl(env.DATABASE_URL, env.NODE_ENV),
    healthPath: "/api/health",
  };
}
