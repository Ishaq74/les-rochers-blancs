import { describe, expect, it } from "vitest";
import { pickTranslation } from "@/core/localized-read";
import { readPublic } from "@/core/public-read";

type Row = {
  id: number;
  slug: string;
  translations: Array<{ locale: string; title: string; description: string }>;
};

const rows: Row[] = [
  {
    id: 1,
    slug: "ski",
    translations: [
      { locale: "fr", title: "Ski", description: "Pistes au Semnoz" },
      { locale: "en", title: "Skiing", description: "Slopes in the Semnoz" },
    ],
  },
  {
    id: 2,
    slug: "restaurant",
    translations: [
      { locale: "fr", title: "Restaurant", description: "Cuisine locale" },
      { locale: "en", title: "Restaurant", description: "Local food" },
    ],
  },
  {
    id: 3,
    slug: "rooms",
    translations: [
      { locale: "fr", title: "Chambres", description: "Vue montagne" },
      { locale: "en", title: "Rooms", description: "Mountain view" },
    ],
  },
  {
    id: 4,
    slug: "half-board",
    translations: [{ locale: "fr", title: "Demi-pension 50%", description: "Offre 50%" }],
  },
  {
    id: 5,
    slug: "sale-500",
    translations: [{ locale: "fr", title: "Soldes 500", description: "500 et plus" }],
  },
];

function toLocalized(row: Row, locale: string) {
  const translation = pickTranslation(row.translations, locale);
  return {
    id: row.id,
    slug: row.slug,
    title: translation?.title ?? "",
    description: translation?.description ?? "",
  };
}

type Item = ReturnType<typeof toLocalized>;

function matches(item: Item, query: string) {
  return [item.title, item.description, item.slug]
    .some((value) => value.toLowerCase().includes(query));
}

describe("public read", () => {
  it("resolves the locale before localizing and falls back to the default", () => {
    const requested: string[] = [];
    const en = readPublic({
      rows,
      locale: "en-GB",
      toLocalized: (row, locale) => {
        requested.push(locale);
        return toLocalized(row, locale);
      },
    });
    expect(en.items[0].title).toBe("Skiing");
    expect(new Set(requested)).toEqual(new Set(["en"]));

    const fallback = readPublic({ rows, locale: "de-DE", toLocalized });
    expect(fallback.items[0].title).toBe("Ski");
    expect(fallback.items[3].title).toBe("Demi-pension 50%");
  });

  it("matches search literally: % is a character, never a wildcard", () => {
    const percent = readPublic({ rows, locale: "fr", toLocalized, matches, search: "%" });
    expect(percent.items.map((item) => item.id)).toEqual([4]);
    expect(percent.total).toBe(1);

    const phrase = readPublic({ rows, locale: "fr", toLocalized, matches, search: " 50% " });
    expect(phrase.items.map((item) => item.id)).toEqual([4]);

    const underscore = readPublic({ rows, locale: "fr", toLocalized, matches, search: "_" });
    expect(underscore.items).toEqual([]);

    const normalized = readPublic({
      rows,
      locale: "fr",
      toLocalized,
      matches: (item, query) => {
        expect(query).toBe("50%");
        return matches(item, query);
      },
      search: " 50% ",
    });
    expect(normalized.items.map((item) => item.id)).toEqual([4]);
  });

  it("paginates and reports total and totalPages", () => {
    const second = readPublic({ rows, locale: "fr", toLocalized, page: 2, limit: 2 });
    expect(second.items.map((item) => item.id)).toEqual([3, 4]);
    expect(second).toMatchObject({ total: 5, page: 2, totalPages: 3 });

    const last = readPublic({ rows, locale: "fr", toLocalized, page: 3, limit: 2 });
    expect(last.items.map((item) => item.id)).toEqual([5]);
    expect(last.totalPages).toBe(3);

    const beyond = readPublic({ rows, locale: "fr", toLocalized, page: 4, limit: 2 });
    expect(beyond.items).toEqual([]);
    expect(beyond.total).toBe(5);

    const empty = readPublic({
      rows: [],
      locale: "fr",
      toLocalized,
      matches,
      search: "absent",
      page: 1,
      limit: 2,
    });
    expect(empty).toEqual({ items: [], total: 0, page: 1, totalPages: 0 });

    const exact = readPublic({ rows: rows.slice(0, 4), locale: "fr", toLocalized, page: 1, limit: 2 });
    expect(exact.totalPages).toBe(2);
  });
});
