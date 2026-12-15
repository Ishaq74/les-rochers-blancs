import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { getTranslation } from "@/core/i18n";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const layout = fs.readFileSync(path.join(root, "src/layouts/BaseLayout.astro"), "utf8");

const EXPECTED: Record<string, string> = {
  fr: "Aller au contenu principal",
  en: "Skip to main content",
  ar: "تخطَ إلى المحتوى الرئيسي",
  zh: "跳到主要内容",
};

describe("skip link", () => {
  it("targets a focusable wrapper around the page slot", () => {
    expect(layout).toContain('href="#main-content"');
    expect(layout).toMatch(/<div[^>]*id="main-content"[^>]*tabindex="-1"[^>]*>/);
    expect(layout).toMatch(/<div id="main-content"[^>]*>\s*<slot \/>\s*<\/div>/);
  });

  it("renders the localized label instead of hardcoded English", () => {
    expect(layout).toContain("{t('a11y.skipToMainContent', lang)}");
    expect(layout).not.toContain(">\n      Skip to main content\n    </a>");
  });

  it("localizes the label in all four catalogues", () => {
    for (const [locale, label] of Object.entries(EXPECTED)) {
      expect(getTranslation("a11y.skipToMainContent", locale), `${locale}: wrong skip label`).toBe(
        label,
      );
    }
  });
});
