import { describe, expect, it } from "vitest";
import { escapeLikePattern, pickTranslation } from "@/core/localized-read";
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

/** Adaptateur mémoire : charge tout, puis `matches` filtre après localisation. */
function matches(item: Item, query: string) {
  return [item.title, item.description, item.slug]
    .some((value) => value.toLowerCase().includes(query));
}

/** Adaptateur SQL factice : préfiltre avec la requête échappée et l'enregistre. */
function sqlLoadRows(source: ReadonlyArray<Row>) {
  const queries: string[] = [];
  const loadRows = (query: string) => {
    const escaped = escapeLikePattern(query);
    queries.push(escaped);
    if (!escaped) return source;
    return source.filter((row) => {
      const item = toLocalized(row, "fr");
      return [item.title, item.description, item.slug]
        .some((value) => escapeLikePattern(value.toLowerCase()).includes(escaped));
    });
  };
  return { loadRows, queries };
}

describe("public read", () => {
  it("resolves the locale before localizing and falls back to the default", async () => {
    const requested: string[] = [];
    const en = await readPublic({
      loadRows: () => rows,
      locale: "en-GB",
      toLocalized: (row, locale) => {
        requested.push(locale);
        return toLocalized(row, locale);
      },
    });
    expect(en.items[0].title).toBe("Skiing");
    expect(new Set(requested)).toEqual(new Set(["en"]));

    const fallback = await readPublic({ loadRows: () => rows, locale: "de-DE", toLocalized });
    expect(fallback.items[0].title).toBe("Ski");
    expect(fallback.items[3].title).toBe("Demi-pension 50%");
  });

  it("matches search literally: % is a character, never a wildcard", async () => {
    const percent = await readPublic({
      loadRows: () => rows,
      locale: "fr",
      toLocalized,
      matches,
      search: "%",
    });
    expect(percent.items.map((item) => item.id)).toEqual([4]);
    expect(percent.total).toBe(1);

    const phrase = await readPublic({
      loadRows: () => rows,
      locale: "fr",
      toLocalized,
      matches,
      search: " 50% ",
    });
    expect(phrase.items.map((item) => item.id)).toEqual([4]);

    const underscore = await readPublic({
      loadRows: () => rows,
      locale: "fr",
      toLocalized,
      matches,
      search: "_",
    });
    expect(underscore.items).toEqual([]);

    const normalized = await readPublic({
      loadRows: () => rows,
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

  it("paginates and reports total and totalPages", async () => {
    const second = await readPublic({
      loadRows: () => rows,
      locale: "fr",
      toLocalized,
      page: 2,
      limit: 2,
    });
    expect(second.items.map((item) => item.id)).toEqual([3, 4]);
    expect(second).toMatchObject({ total: 5, page: 2, totalPages: 3 });

    const last = await readPublic({
      loadRows: () => rows,
      locale: "fr",
      toLocalized,
      page: 3,
      limit: 2,
    });
    expect(last.items.map((item) => item.id)).toEqual([5]);
    expect(last.totalPages).toBe(3);

    const beyond = await readPublic({
      loadRows: () => rows,
      locale: "fr",
      toLocalized,
      page: 4,
      limit: 2,
    });
    expect(beyond.items).toEqual([]);
    expect(beyond.total).toBe(5);

    const empty = await readPublic({
      loadRows: () => [],
      locale: "fr",
      toLocalized,
      matches,
      search: "absent",
      page: 1,
      limit: 2,
    });
    expect(empty).toEqual({ items: [], total: 0, page: 1, totalPages: 0 });

    const exact = await readPublic({
      loadRows: () => rows.slice(0, 4),
      locale: "fr",
      toLocalized,
      page: 1,
      limit: 2,
    });
    expect(exact.totalPages).toBe(2);
  });

  it("passe la requête échappée à l'adaptateur SQL, sans filtre mémoire", async () => {
    const sql = sqlLoadRows(rows);
    const result = await readPublic({
      loadRows: sql.loadRows,
      locale: "fr",
      toLocalized,
      search: " 50% ",
    });
    expect(sql.queries).toEqual(["50\\%"]);
    expect(result.items.map((item) => item.id)).toEqual([4]);
    expect(result).toMatchObject({ total: 1, page: 1, totalPages: 1 });
  });

  it("échappe %, _ et \\ et normalise la requête pour l'adaptateur SQL", async () => {
    const sql = sqlLoadRows(rows);
    const result = await readPublic({
      loadRows: sql.loadRows,
      locale: "fr",
      toLocalized,
      search: " 50%_\\x ",
    });
    expect(sql.queries).toEqual(["50\\%\\_\\\\x"]);
    expect(result.items).toEqual([]);

    const normalized = sqlLoadRows(rows);
    const lower = await readPublic({
      loadRows: normalized.loadRows,
      locale: "fr",
      toLocalized,
      search: " SEMnoz ",
    });
    expect(normalized.queries).toEqual(["semnoz"]);
    expect(lower.items.map((item) => item.id)).toEqual([1]);
  });

  it("l'adaptateur mémoire reçoit la requête normalisée et filtre après localisation", async () => {
    const queries: string[] = [];
    const result = await readPublic({
      loadRows: (query) => {
        queries.push(query);
        return rows;
      },
      locale: "en",
      toLocalized,
      matches,
      search: " SEMnoz ",
    });
    expect(queries).toEqual(["semnoz"]);
    expect(result.items.map((item) => item.id)).toEqual([1]);
  });
});
