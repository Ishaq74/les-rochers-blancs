import { describe, expect, it } from "vitest";
import {
  PRESENTATIONS,
  cookieSource,
  localStorageSource,
  noStoredValue,
  resolvePresentation,
  resolveView,
} from "@/core/presentation";

describe("presentation preferences", () => {
  it("keeps the ADR 0003 storage keys, values and fallbacks", () => {
    expect(PRESENTATIONS["blog-list"]).toMatchObject({
      storageKey: "blog-view",
      storage: "cookie",
      allowed: ["grid", "horizontal"],
      fallback: "grid",
    });
    expect(PRESENTATIONS["services-list"]).toMatchObject({
      storageKey: "services-view",
      storage: "cookie",
      allowed: ["grid", "list"],
      fallback: "grid",
    });
    expect(PRESENTATIONS["blog-reader"]).toMatchObject({
      storageKey: "blog-reader",
      storage: "cookie",
      allowed: ["standard", "reader"],
      fallback: "standard",
    });
    expect(PRESENTATIONS["services-reader"]).toMatchObject({
      storageKey: "services-reader",
      storage: "cookie",
      allowed: ["standard", "reader"],
      fallback: "standard",
    });
    expect(PRESENTATIONS["admin-blog"]).toMatchObject({
      storageKey: "blog-admin-view",
      storage: "local",
      allowed: ["cards", "list", "table"],
      fallback: "cards",
    });
    expect(PRESENTATIONS["admin-services"]).toMatchObject({
      storageKey: "services-admin-view",
      storage: "local",
      allowed: ["cards", "list", "table"],
      fallback: "cards",
    });
  });

  it("resolves a stored value purely, rejecting anything outside the allow-list", () => {
    const allowed = ["grid", "list"] as const;
    expect(resolveView("list", allowed, "grid")).toBe("list");
    expect(resolveView("table", allowed, "grid")).toBe("grid");
    expect(resolveView("", allowed, "grid")).toBe("grid");
    expect(resolveView(undefined, allowed, "grid")).toBe("grid");
    expect(resolveView(null, allowed, "grid")).toBe("grid");
  });

  it("resolves public presentations from Astro-style cookies", () => {
    const cookies = {
      get(name: string) {
        const values: Record<string, string> = {
          "blog-view": "horizontal",
          "services-view": "unknown",
          "blog-reader": "reader",
        };
        return values[name] ? { value: values[name] } : undefined;
      },
    };
    const source = cookieSource(cookies);
    expect(resolvePresentation("blog-list", source)).toBe("horizontal");
    expect(resolvePresentation("services-list", source)).toBe("grid");
    expect(resolvePresentation("blog-reader", source)).toBe("reader");
    expect(resolvePresentation("services-reader", source)).toBe("standard");
  });

  it("resolves admin presentations from Web Storage, with a server-safe fallback", () => {
    const storage = {
      getItem(key: string) {
        return key === "blog-admin-view" ? "table" : null;
      },
    };
    expect(resolvePresentation("admin-blog", localStorageSource(storage))).toBe("table");
    expect(resolvePresentation("admin-services", localStorageSource(storage))).toBe("cards");
    expect(resolvePresentation("admin-blog", localStorageSource())).toBe("cards");
    expect(resolvePresentation("blog-list", noStoredValue)).toBe("grid");
  });
});
