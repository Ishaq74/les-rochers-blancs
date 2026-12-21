import { describe, expect, it } from "vitest";
import {
  createIntakePolicy,
  resolveClientAddressMode,
  resolveTrustedProxies,
  scopeForPath,
} from "@/core/intake-policy";
import { createMemoryCounterStore } from "../fakes/memory-counter-store";

function policy(
  nowRef: { value: number },
  trustedProxies: readonly string[] = [],
  clientAddressMode: "proxy" | "render" | "vercel" = "proxy",
) {
  return createIntakePolicy({
    clock: () => nowRef.value,
    store: createMemoryCounterStore(),
    trustedProxies,
    clientAddressMode,
    authMax: 3,
  });
}

describe("intake policy", () => {
  it("blocks a public write after the configured number of attempts", async () => {
    const now = { value: 0 };
    const intake = policy(now);

    for (let i = 0; i < 5; i++) {
      expect((await intake.throttle("contact", "192.0.2.1")).allowed).toBe(true);
    }
    expect((await intake.throttle("contact", "192.0.2.1")).allowed).toBe(false);
  });

  it("opens a new window after the TTL", async () => {
    const now = { value: 0 };
    const intake = policy(now);

    for (let i = 0; i < 5; i++) await intake.throttle("contact", "192.0.2.1");
    now.value = 60 * 60 * 1000;
    expect((await intake.throttle("contact", "192.0.2.1")).allowed).toBe(true);
  });

  it("applies conservative limits to auth account endpoints", async () => {
    const intake = policy({ value: 0 });
    for (const scope of ["signUp", "passwordReset", "verificationEmail"] as const) {
      for (let i = 0; i < 3; i++) {
        expect((await intake.throttle(scope, "198.51.100.4")).allowed).toBe(true);
      }
      expect((await intake.throttle(scope, "198.51.100.4")).allowed).toBe(false);
    }
  });

  it("ignores forwarding headers when no trusted proxy is configured", () => {
    const intake = policy({ value: 0 });

    expect(intake.clientIp("203.0.113.10", new Headers({
      "x-forwarded-for": "198.51.100.99, 10.0.0.1",
      "x-real-ip": "198.51.100.99",
    }))).toBe("203.0.113.10");
    expect(intake.clientIp(undefined)).toBe("unknown");
  });

  it("does not let a spoofed X-Forwarded-For create a new throttle bucket", async () => {
    const now = { value: 0 };
    const intake = policy(now);
    const spoofed = (address: string) => new Headers({ "x-forwarded-for": address });

    for (let i = 0; i < 5; i++) {
      expect((await intake.throttle(
        "contact",
        intake.clientIp("203.0.113.10", spoofed(`198.51.100.${i}`)),
      )).allowed).toBe(true);
    }

    // Same socket, different attacker-controlled header: still the same bucket.
    expect((await intake.throttle(
      "contact",
      intake.clientIp("203.0.113.10", spoofed("192.0.2.77")),
    )).allowed).toBe(false);
  });

  it("trusts forwarding headers only from an explicitly configured proxy", () => {
    const intake = policy({ value: 0 }, ["10.0.0.1"]);

    expect(intake.clientIp("10.0.0.1", new Headers({
      "x-forwarded-for": "198.51.100.99, 10.0.0.1",
    }))).toBe("198.51.100.99");
    // A different socket peer is not trusted, even with the same header.
    expect(intake.clientIp("203.0.113.10", new Headers({
      "x-forwarded-for": "198.51.100.99, 10.0.0.1",
    }))).toBe("203.0.113.10");
  });

  it("fails fast in production when no trusted proxy allowlist is configured", () => {
    expect(() => resolveTrustedProxies({ NODE_ENV: "production" })).toThrow(
      /TRUSTED_PROXY_IPS.*required in production.*real client/,
    );
  });

  it("resolves the configured trusted proxy allowlist in production", () => {
    expect(resolveTrustedProxies({
      NODE_ENV: "production",
      TRUSTED_PROXY_IPS: "10.0.0.1, ::ffff:10.0.0.2",
    })).toEqual([
      "10.0.0.1",
      "10.0.0.2",
    ]);
  });

  it("rejects empty or invalid proxy allowlists in production", () => {
    expect(() => resolveTrustedProxies({
      NODE_ENV: "production",
      TRUSTED_PROXY_IPS: ",,",
    })).toThrow(/required in production/);
    expect(() => resolveTrustedProxies({
      NODE_ENV: "production",
      TRUSTED_PROXY_IPS: "not-an-ip",
    })).toThrow(/invalid trusted proxy IP/);
  });

  it("uses the sanitised Cloudflare client header on Render", () => {
    const env = { NODE_ENV: "production", RENDER: "true" };
    expect(resolveClientAddressMode(env)).toBe("render");
    expect(resolveTrustedProxies(env)).toEqual([]);
    const intake = policy({ value: 0 }, [], "render");

    expect(intake.clientIp("10.0.0.8", new Headers({
      "cf-connecting-ip": "198.51.100.24",
      "x-forwarded-for": "192.0.2.200",
    }))).toBe("198.51.100.24");
    expect(intake.clientIp("10.0.0.8", new Headers({
      "x-forwarded-for": "192.0.2.200",
    }))).toBe("10.0.0.8");
    expect(intake.clientIp("10.0.0.8", new Headers({
      "cf-connecting-ip": "not-an-ip",
    }))).toBe("10.0.0.8");
  });

  it("uses the adapter-provided client address on Vercel", () => {
    const env = { NODE_ENV: "production", VERCEL: "1" };
    expect(resolveClientAddressMode(env)).toBe("vercel");
    expect(resolveTrustedProxies(env)).toEqual([]);
    const intake = policy({ value: 0 }, [], "vercel");

    expect(intake.clientIp("198.51.100.24", new Headers({
      "x-forwarded-for": "192.0.2.200",
    }))).toBe("198.51.100.24");
  });

  it("lets an explicit proxy allowlist override platform detection", () => {
    expect(resolveClientAddressMode({
      NODE_ENV: "production",
      RENDER: "true",
      TRUSTED_PROXY_IPS: "10.0.0.1",
    })).toBe("proxy");
  });

  it("trusts loopback by default outside production", () => {
    const env = { NODE_ENV: "development" };

    expect(() => resolveTrustedProxies(env)).not.toThrow();
    expect(resolveTrustedProxies(env)).toEqual(["127.0.0.1"]);
  });

  it("rejects a filled honeypot", () => {
    const intake = policy({ value: 0 });

    expect(intake.isHoneypot("")).toBe(false);
    expect(intake.isHoneypot("bot@example.com")).toBe(true);
  });

  it("maps only known public write targets to a scope", () => {
    expect(scopeForPath("/api/auth/sign-in/email")).toBe("login");
    expect(scopeForPath("/api/auth/sign-up/email")).toBe("signUp");
    expect(scopeForPath("/api/auth/request-password-reset")).toBe("passwordReset");
    expect(scopeForPath("/api/auth/send-verification-email")).toBe("verificationEmail");
    expect(scopeForPath("/_actions/sendContact")).toBe("contact");
    expect(scopeForPath("/_actions/submitComment")).toBe("comment");
    expect(scopeForPath("/_actions/submitReview")).toBe("review");
    expect(scopeForPath("/admin/settings")).toBeNull();
  });
});
