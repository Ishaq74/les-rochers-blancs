import { describe, expect, it } from "vitest";
import {
  PRESENTATIONS,
  cookieSource,
  noStoredValue,
  resolvePresentation,
  resolveView,
  type PresentationKind,
} from "@/core/presentation";

const PUBLIC_KINDS: readonly PresentationKind[] = [
  "blog-list",
  "blog-reader",
];

describe("presentation preferences", () => {
  it("declares only the live public kinds", () => {
    expect(Object.keys(PRESENTATIONS).sort()).toEqual([...PUBLIC_KINDS].sort());
  });

  it("keeps the ADR 0003 storage keys, values and fallbacks for public kinds", () => {
    expect(PRESENTATIONS["blog-list"]).toMatchObject({
      storageKey: "blog-view",
      storage: "cookie",
      allowed: ["grid", "horizontal"],
      fallback: "grid",
    });
    expect(PRESENTATIONS["blog-reader"]).toMatchObject({
      storageKey: "blog-reader",
      storage: "cookie",
      allowed: ["standard", "reader"],
      fallback: "standard",
    });
  });

  it("resolves a stored value purely, rejecting anything outside the allow-list", () => {
    const allowed = ["grid", "list"] as const;
    expect(resolveView("list", allowed, "grid")).toBe("list");
    expect(resolveView("unknown", allowed, "grid")).toBe("grid");
    expect(resolveView("", allowed, "grid")).toBe("grid");
    expect(resolveView(undefined, allowed, "grid")).toBe("grid");
    expect(resolveView(null, allowed, "grid")).toBe("grid");
  });

  it("resolves public presentations from Astro-style cookies, falling back for unknown values", () => {
    const cookies = {
      get(name: string) {
        const values: Record<string, string> = {
          "blog-view": "horizontal",
          "blog-reader": "reader",
        };
        return values[name] ? { value: values[name] } : undefined;
      },
    };
    const source = cookieSource(cookies);
    expect(resolvePresentation("blog-list", source)).toBe("horizontal");
    expect(resolvePresentation("blog-reader", source)).toBe("reader");
  });

  it("falls back for every public kind when no preference is stored", () => {
    for (const kind of PUBLIC_KINDS) {
      expect(resolvePresentation(kind, noStoredValue)).toBe(PRESENTATIONS[kind].fallback);
    }
  });

  it("rejette l'ancien alias list au lieu de dupliquer la vue horizontale", () => {
    expect(PRESENTATIONS["blog-list"].options.map((option) => option.value)).toEqual([
      "grid",
      "horizontal",
    ]);
    expect(resolvePresentation("blog-list", { read: () => "list" })).toBe("grid");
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
      "blog-reader": {
        options: [
          { value: "standard", labelKey: "common.standardView", icon: "mdi:file-document-outline" },
          { value: "reader", labelKey: "common.readerView", icon: "mdi:book-open-outline" },
        ],
        spacing: "mt-4",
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
