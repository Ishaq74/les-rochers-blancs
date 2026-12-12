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

import { readingTimeMinutes } from "@/core/reading";

describe("reading time", () => {
  it("estimates from visible words, not Markdown syntax", () => {
    expect(readingTimeMinutes(null)).toBe(1);
    expect(readingTimeMinutes("word ".repeat(220))).toBe(1);
    expect(readingTimeMinutes("word ".repeat(221))).toBe(2);
    expect(readingTimeMinutes("# Title\n**bold** `.repeat(200)`")).toBe(1);
  });
});
