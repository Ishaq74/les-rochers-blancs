import { describe, expect, it, vi } from "vitest";
import { createFreshnessPolicy } from "@/core/freshness";

describe("freshness policy", () => {
  it("serves a cached value until the TTL expires", async () => {
    let now = 0;
    const policy = createFreshnessPolicy({ clock: () => now, ttlMs: 100 });
    const loader = vi.fn(async () => "first");

    expect(await policy.read("cms", "hero.title", loader)).toBe("first");
    now = 99;
    expect(await policy.read("cms", "hero.title", loader)).toBe("first");
    expect(loader).toHaveBeenCalledTimes(1);

    now = 100;
    loader.mockResolvedValueOnce("second");
    expect(await policy.read("cms", "hero.title", loader)).toBe("second");
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("reloads a scope as soon as a writer declares a change", async () => {
    let now = 0;
    const policy = createFreshnessPolicy({ clock: () => now, ttlMs: 10_000 });
    const loader = vi.fn(async () => "before");

    expect(await policy.read("site", "phone", loader)).toBe("before");
    policy.declareChange("site");
    loader.mockResolvedValueOnce("after");

    expect(await policy.read("site", "phone", loader)).toBe("after");
  });

  it("does not invalidate other scopes", async () => {
    const policy = createFreshnessPolicy({ clock: () => 0, ttlMs: 10_000 });
    const cms = vi.fn(async () => "cms");
    const site = vi.fn(async () => "site");

    await policy.read("cms", "a", cms);
    await policy.read("site", "a", site);
    policy.declareChange("cms");
    await policy.read("cms", "a", cms);
    await policy.read("site", "a", site);

    expect(cms).toHaveBeenCalledTimes(2);
    expect(site).toHaveBeenCalledTimes(1);
  });

  it("propagates a failed read instead of caching empty data", async () => {
    const policy = createFreshnessPolicy({ clock: () => 0, ttlMs: 10_000 });

    await expect(
      policy.read("cms", "a", async () => {
        throw new Error("database down");
      }),
    ).rejects.toThrow("database down");
  });
});
