import { describe, expect, it } from "vitest";
import { findMissingNamespaces } from "../../scripts/check-i18n";

describe("i18n catalogue contract", () => {
  it("detects a locale missing a namespace present in the default locale", () => {
    const missing = findMissingNamespaces({
      fr: { common: {}, admin: {} },
      en: { common: {} },
    });

    expect(missing).toEqual([{ locale: "en", namespace: "admin" }]);
  });

  it("accepts catalogues with the same namespaces", () => {
    const missing = findMissingNamespaces({
      fr: { common: {}, admin: {} },
      en: { common: {}, admin: {} },
    });

    expect(missing).toEqual([]);
  });
});
