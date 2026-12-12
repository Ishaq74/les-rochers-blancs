import { describe, expect, it } from "vitest";
import { createIntakePolicy, scopeForPath } from "@/core/intake-policy";
import { createMemoryCounterStore } from "../fakes/memory-counter-store";

function policy(nowRef: { value: number }) {
  return createIntakePolicy({
    clock: () => nowRef.value,
    store: createMemoryCounterStore(),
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

  it("uses the proxy-appended address instead of a client-controlled prefix", async () => {
    const intake = policy({ value: 0 });

    expect(
      intake.clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" })),
    ).toBe("10.0.0.1");
    expect(intake.clientIp(new Headers())).toBe("unknown");
  });

  it("rejects a filled honeypot", () => {
    const intake = policy({ value: 0 });

    expect(intake.isHoneypot("")).toBe(false);
    expect(intake.isHoneypot("bot@example.com")).toBe(true);
  });

  it("maps only known public write targets to a scope", () => {
    expect(scopeForPath("/api/auth/sign-in/email")).toBe("login");
    expect(scopeForPath("/_actions/sendContact")).toBe("contact");
    expect(scopeForPath("/_actions/submitComment")).toBe("comment");
    expect(scopeForPath("/_actions/submitReview")).toBe("review");
    expect(scopeForPath("/admin/settings")).toBeNull();
  });
});
