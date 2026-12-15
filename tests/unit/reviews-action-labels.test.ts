import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getTranslation } from "@/core/catalogue";
import type { Locale } from "@/core/i18n";
import { reviewTable } from "@/modules/reviews/admin/columns";

const localesDir = path.resolve(process.cwd(), "src/i18n/locales");
const locales: Locale[] = ["fr", "en", "ar", "zh"];
const requiredKeys = [
  "reviews.table.approve",
  "reviews.table.reject",
  "reviews.table.delete",
  "reviews.table.confirmDelete",
  "reviews.table.withdrawVote",
];

function valueAt(catalogue: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (value && typeof value === "object" && part in value) {
      return (value as Record<string, unknown>)[part];
    }
    return undefined;
  }, catalogue);
}

describe("review moderation labels", () => {
  it("defines every new label in all four locale catalogues", () => {
    for (const locale of locales) {
      const catalogue = JSON.parse(fs.readFileSync(path.join(localesDir, `${locale}.json`), "utf8"));
      for (const key of requiredKeys) {
        expect(valueAt(catalogue, key), `${locale} is missing ${key}`).toEqual(expect.any(String));
        expect(valueAt(catalogue, key), `${locale} has an empty ${key}`).not.toBe("");
      }
    }
  });

  it("labels row actions with the real moderation operations", () => {
    for (const lang of locales) {
      const actions = reviewTable.rowActions!({ lang, result: { items: [], total: 0, page: 1, totalPages: 1 } });
      expect(actions.map((action) => action.kind), lang).toEqual(["approve", "reject", "delete"]);
      expect(actions.map((action) => action.label), lang).toEqual([
        getTranslation("reviews.table.approve", lang),
        getTranslation("reviews.table.reject", lang),
        getTranslation("reviews.table.delete", lang),
      ]);
    }
  });
});
