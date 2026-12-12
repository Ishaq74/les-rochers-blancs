import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/modules/blog/components", () => ({}));
vi.mock("@/modules/blog/components/admin", () => ({}));
vi.mock("@/modules/blog/components/cards", () => ({}));
vi.mock("@/modules/blog/components/lists", () => ({}));
vi.mock("@/modules/blog/components/single", () => ({}));
vi.mock("@/modules/blog/components/ui", () => ({}));
vi.mock("@/modules/services/components", () => ({}));
vi.mock("@/modules/services/components/admin", () => ({}));

import { readingTimeMinutes } from "@/lib/reading";
import { blogPresentations } from "@/modules/blog/module";
import { servicesPresentations } from "@/modules/services/module";

describe("multi-format presentations", () => {
  it("declares the presentation variants for Post", () => {
    expect(blogPresentations.card).toEqual(
      expect.arrayContaining(["default", "compact", "featured", "horizontal"]),
    );
    expect(blogPresentations.list).toEqual(expect.arrayContaining(["default", "dense", "search"]));
    expect(blogPresentations.single).toEqual(expect.arrayContaining(["default", "reader"]));
    expect(blogPresentations.ui).toEqual(expect.arrayContaining(["view-toggle", "reader-toggle"]));
  });

  it("declares the presentation variants for Service", () => {
    expect(servicesPresentations.card).toEqual(
      expect.arrayContaining(["default", "compact", "featured", "horizontal"]),
    );
    expect(servicesPresentations.list).toEqual(expect.arrayContaining(["default", "dense", "search"]));
    expect(servicesPresentations.single).toEqual(expect.arrayContaining(["default", "reader"]));
    expect(servicesPresentations.ui).toEqual(expect.arrayContaining(["view-toggle", "reader-toggle"]));
  });

  it("estimates reading time from visible words, not Markdown syntax", () => {
    expect(readingTimeMinutes(null)).toBe(1);
    expect(readingTimeMinutes("word ".repeat(220))).toBe(1);
    expect(readingTimeMinutes("word ".repeat(221))).toBe(2);
    expect(readingTimeMinutes("# Title\n**bold** `.repeat(200)`")).toBe(1);
  });
});
