import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALES,
  extractUsedKeys,
  findLocaleDrift,
  findMissingDefaultKeys,
  getCatalogueSection,
  getTranslation,
} from "@/core/catalogue";

describe("catalogue", () => {
  it("owns the single locale list and its default", () => {
    expect(LOCALES).toEqual(["fr", "en", "ar", "zh"]);
    expect(DEFAULT_LOCALE).toBe("fr");
  });

  it("falls back explicitly to the default locale", () => {
    const catalogues = {
      fr: { common: { hello: "Bonjour" } },
      en: {},
    };

    expect(getTranslation("common.hello", "en", catalogues)).toBe("Bonjour");
  });

  it("throws when a key is missing from the default locale instead of returning the raw key", () => {
    const catalogues = { fr: { common: {} }, en: {} };

    expect(() => getTranslation("common.missing", "en", catalogues)).toThrow(/Missing translation/);
  });

  it("falls back a whole section the same way", () => {
    const catalogues = {
      fr: { hero: { title: "Bienvenue" } },
      en: {},
    };

    expect(getCatalogueSection("hero", "en", catalogues)).toEqual({ title: "Bienvenue" });
  });

  it("detects a used key missing from the default locale", () => {
    const catalogues = { fr: { common: {} }, en: { common: { hello: "Hello" } } };

    expect(findMissingDefaultKeys(catalogues, ["common.hello"])).toEqual(["common.hello"]);
  });

  it("detects a locale file that is not in the owned list", () => {
    const catalogues = { fr: {}, en: {}, ar: {}, zh: {}, de: {} };

    expect(findLocaleDrift(catalogues)).toEqual([{ locale: "de", problem: "unknown" }]);
  });

  it("extracts keys actually used by t() and cms()", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "catalogue-used-"));
    fs.writeFileSync(
      path.join(dir, "page.astro"),
      `t("common.hello", lang)\ncms("hero", "title", lang, "hero.heading")`,
    );

    try {
      expect([...extractUsedKeys(dir)].sort()).toEqual(["common.hello", "hero.heading"]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
