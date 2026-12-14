import { describe, expect, it } from "vitest";
import { getTranslation, type Locale } from "@/core/i18n";
import { ADMIN_NAV_LABEL_KEYS } from "@/core/registry";

const locales: Locale[] = ["fr", "en", "ar", "zh"];

describe("admin messages navigation label", () => {
  it("resolves the messages nav label to the page title in every locale", () => {
    const navLabelKey = ADMIN_NAV_LABEL_KEYS.messages;
    expect(navLabelKey, "the admin nav must declare a label key for messages").toEqual(
      expect.any(String),
    );

    for (const lang of locales) {
      // The page title is the independent source of truth: it comes from the
      // `messages.title` key the Messages page itself renders as its <h1>.
      const pageTitle = getTranslation("messages.title", lang);
      const navLabel = getTranslation(navLabelKey, lang);
      expect(navLabel, `${lang}: nav label must match the Messages page title`).toBe(pageTitle);
    }
  });
});
