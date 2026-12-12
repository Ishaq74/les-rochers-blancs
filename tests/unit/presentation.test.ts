import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PRESENTATIONS,
  bindViewChange,
  cookieSource,
  localStorageSource,
  noStoredValue,
  resolvePresentation,
  resolveView,
  type PresentationKind,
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

  it("tire les options, icônes, clés i18n et espacements de la config partagée", () => {
    const expected: Record<PresentationKind, {
      options: ReadonlyArray<{ value: string; labelKey: string; icon: string }>;
      spacing: string;
    }> = {
      "blog-list": {
        options: [
          { value: "grid", labelKey: "common.gridView", icon: "mdi:view-grid" },
          { value: "horizontal", labelKey: "common.listView", icon: "mdi:view-headline" },
        ],
        spacing: "mt-6",
      },
      "services-list": {
        options: [
          { value: "grid", labelKey: "common.gridView", icon: "mdi:view-grid" },
          { value: "list", labelKey: "common.listView", icon: "mdi:view-headline" },
        ],
        spacing: "mt-6",
      },
      "blog-reader": {
        options: [
          { value: "standard", labelKey: "common.standardView", icon: "mdi:file-document-outline" },
          { value: "reader", labelKey: "common.readerView", icon: "mdi:book-open-outline" },
        ],
        spacing: "mt-4",
      },
      "services-reader": {
        options: [
          { value: "standard", labelKey: "common.standardView", icon: "mdi:file-document-outline" },
          { value: "reader", labelKey: "common.readerView", icon: "mdi:book-open-outline" },
        ],
        spacing: "mt-4",
      },
      "admin-blog": {
        options: [
          { value: "cards", labelKey: "common.cardsView", icon: "mdi:view-grid" },
          { value: "list", labelKey: "common.listView", icon: "mdi:view-headline" },
          { value: "table", labelKey: "common.tableView", icon: "mdi:table" },
        ],
        spacing: "",
      },
      "admin-services": {
        options: [
          { value: "cards", labelKey: "common.cardsView", icon: "mdi:view-grid" },
          { value: "list", labelKey: "common.listView", icon: "mdi:view-headline" },
          { value: "table", labelKey: "common.tableView", icon: "mdi:table" },
        ],
        spacing: "",
      },
    };

    for (const [kind, spec] of Object.entries(expected)) {
      const preference = PRESENTATIONS[kind as PresentationKind];
      expect(preference.options).toEqual(spec.options);
      expect(preference.allowed).toEqual(spec.options.map((option) => option.value));
      expect(preference.spacing).toBe(spec.spacing);
    }
  });
});

describe("bindViewChange", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("possède la vue courante et ne réagit qu'à sa propre clé", () => {
    const listeners: Array<(event: unknown) => void> = [];
    vi.stubGlobal("window", {
      addEventListener(type: string, listener: (event: unknown) => void) {
        if (type === "view-change") listeners.push(listener);
      },
    });

    const rendered: string[] = [];
    const render = bindViewChange("blog-admin-view", "cards", (view) => rendered.push(view));
    render();
    listeners[0]({ detail: { key: "services-admin-view", value: "table" } });
    listeners[0]({ detail: { key: "blog-admin-view" } });
    listeners[0]({ detail: { key: "blog-admin-view", value: "table" } });
    render();

    expect(rendered).toEqual(["cards", "cards", "table", "table"]);
  });
});
