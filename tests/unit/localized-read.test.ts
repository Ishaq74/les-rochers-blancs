import { describe, expect, it } from "vitest";
import { escapeLikePattern, pickTranslation, resolveLocale } from "@/core/localized-read";

describe("localized read", () => {
  it("escapes SQL LIKE wildcards so a search cannot change meaning", () => {
    expect(escapeLikePattern("50%_done\\now")).toBe("50\\%\\_done\\\\now");
  });

  it("normalizes a locale and falls back to the default", () => {
    expect(resolveLocale("fr-FR")).toBe("fr");
    expect(resolveLocale("de-DE")).toBe("fr");
  });

  it("picks the requested translation then the default one", () => {
    const translations = [
      { locale: "fr", title: "Bonjour" },
      { locale: "en", title: "Hello" },
    ];

    expect(pickTranslation(translations, "en")?.title).toBe("Hello");
    expect(pickTranslation(translations, "ar")?.title).toBe("Bonjour");
    expect(pickTranslation([], "en")).toBeUndefined();
  });
});
