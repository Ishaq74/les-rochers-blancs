import { describe, expect, it } from "vitest";
import { getDeploymentConfig } from "@/core/deployment-config";

describe("deployment config", () => {
  it("owns the public origin and derives trusted origins in production", () => {
    const config = getDeploymentConfig({
      SITE_URL: "https://lesrochersblancs.fr/",
      BETTER_AUTH_URL: "https://wrong.example",
      DATABASE_URL: "postgresql://user:pass@db.example:5432/app?sslmode=require",
      NODE_ENV: "production",
    });

    expect(config.publicOrigin).toBe("https://lesrochersblancs.fr");
    expect(config.trustedOrigins).toEqual(["https://lesrochersblancs.fr"]);
    expect(config.healthPath).toBe("/api/health");
  });

  it("adds local development origins outside production", () => {
    const config = getDeploymentConfig({
      SITE_URL: "http://localhost:4321",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/app?sslmode=disable",
    });

    expect(config.trustedOrigins).toEqual([
      "http://localhost:4321",
      "http://127.0.0.1:4321",
    ]);
  });

  it("falls back to the legacy auth URL when no site URL is set", () => {
    const config = getDeploymentConfig({
      BETTER_AUTH_URL: "https://legacy.example",
      DATABASE_URL: "postgresql://user:pass@db.example:5432/app?sslmode=require",
    });

    expect(config.publicOrigin).toBe("https://legacy.example");
  });

  it("fails closed on a missing or invalid origin", () => {
    expect(() => getDeploymentConfig({ DATABASE_URL: "postgresql://u:p@h:5432/d" })).toThrow();
    expect(() => getDeploymentConfig({ SITE_URL: "not-a-url", DATABASE_URL: "postgresql://u:p@h:5432/d" })).toThrow();
  });

  it("rejects http in production", () => {
    expect(() =>
      getDeploymentConfig({
        SITE_URL: "http://lesrochersblancs.fr",
        DATABASE_URL: "postgresql://u:p@h:5432/d?sslmode=require",
        NODE_ENV: "production",
      }),
    ).toThrow();
  });

  it("allows config resolution without a database URL during the Docker build", () => {
    // `astro build` sets NODE_ENV=production while loading the config and the
    // Docker build stage intentionally has no .env or DATABASE_URL.
    for (const NODE_ENV of [undefined, "production"]) {
      const config = getDeploymentConfig({
        SITE_URL: "https://lesrochersblancs.fr",
        ...(NODE_ENV ? { NODE_ENV } : {}),
      });

      expect(config.publicOrigin).toBe("https://lesrochersblancs.fr");
      expect(config.ssl).toBe(false);
    }
  });

  it("resolves SSL from the database mode", () => {
    const requireConfig = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@h:5432/d?sslmode=require",
      NODE_ENV: "production",
    });
    const disableConfig = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@h:5432/d?sslmode=disable",
      NODE_ENV: "production",
    });

    expect(requireConfig.ssl).toBe("require");
    expect(disableConfig.ssl).toBe(false);
  });

  it("uses the internal Docker network rule when no mode is given", () => {
    const config = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@db:5432/d",
      NODE_ENV: "production",
    });

    expect(config.ssl).toBe(false);
  });

  it("defaults to no TLS for loopback hosts in production", () => {
    for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
      const config = getDeploymentConfig({
        SITE_URL: "https://example.fr",
        DATABASE_URL: `postgresql://u:p@${host}:5432/d`,
        NODE_ENV: "production",
      });
      expect(config.ssl).toBe(false);
    }
  });

  it("defaults to TLS for remote hosts only in production", () => {
    const prod = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@db.example:5432/d",
      NODE_ENV: "production",
    });
    const dev = getDeploymentConfig({
      SITE_URL: "http://localhost:4321",
      DATABASE_URL: "postgresql://u:p@db.example:5432/d",
      NODE_ENV: "development",
    });
    expect(prod.ssl).toBe("require");
    expect(dev.ssl).toBe(false);
  });

  it("honours PGSSLMODE as an explicit fallback", () => {
    const requireConfig = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@localhost:5432/d",
      NODE_ENV: "production",
      PGSSLMODE: "require",
    });
    const disableConfig = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@db.example:5432/d",
      NODE_ENV: "production",
      PGSSLMODE: "disable",
    });
    expect(requireConfig.ssl).toBe("require");
    expect(disableConfig.ssl).toBe(false);
  });

  it("lets the sslmode query parameter win over PGSSLMODE", () => {
    const config = getDeploymentConfig({
      SITE_URL: "https://example.fr",
      DATABASE_URL: "postgresql://u:p@localhost:5432/d?sslmode=disable",
      NODE_ENV: "production",
      PGSSLMODE: "require",
    });
    expect(config.ssl).toBe(false);
  });

  it("rejects an unknown SSL mode instead of guessing", () => {
    expect(() =>
      getDeploymentConfig({
        SITE_URL: "https://example.fr",
        DATABASE_URL: "postgresql://u:p@h:5432/d?sslmode=maybe",
        NODE_ENV: "production",
      }),
    ).toThrow();
    expect(() =>
      getDeploymentConfig({
        SITE_URL: "https://example.fr",
        DATABASE_URL: "postgresql://u:p@h:5432/d",
        NODE_ENV: "production",
        PGSSLMODE: "maybe",
      }),
    ).toThrow();
  });
});
