import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const localesDir = path.resolve(process.cwd(), "src/i18n/locales");
const locales = ["fr", "en", "ar", "zh"];
const newKeys = [
  "comments.form.signIn",
  "comments.form.editedPending",
  "comments.table.account",
];

function valueAt(catalogue: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (value && typeof value === "object" && part in value) {
      return (value as Record<string, unknown>)[part];
    }
    return undefined;
  }, catalogue);
}

describe("comment authorship labels", () => {
  it("defines every new label in all four locale catalogues", () => {
    for (const locale of locales) {
      const catalogue = JSON.parse(fs.readFileSync(path.join(localesDir, `${locale}.json`), "utf8"));
      for (const key of newKeys) {
        expect(valueAt(catalogue, key), `${locale} is missing ${key}`).toEqual(expect.any(String));
        expect(valueAt(catalogue, key), `${locale} has an empty ${key}`).not.toBe("");
      }
    }
  });
});
