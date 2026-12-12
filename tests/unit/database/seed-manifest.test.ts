import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import * as schema from "@/db/schema";
import { seedManifest } from "@/database/data/manifest";
import postTranslations from "@/database/data/13b-blog-post-translations.data";
import categoryTranslations from "@/database/data/11b-blog-category-translations.data";

const dataDir = resolve(process.cwd(), "src/database/data");
const expected = [
  ["01-users.data.ts", "user"],
  ["02-site-settings.data.ts", "siteSettings"],
  ["11-blog-categories.data.ts", "blogCategories"],
  ["11b-blog-category-translations.data.ts", "blogCategoryTranslations"],
  ["13-blog-posts.data.ts", "blogPosts"],
  ["13b-blog-post-translations.data.ts", "blogPostTranslations"],
  ["14-blog-post-categories.data.ts", "blogPostCategories"],
  ["16-blog-comments.data.ts", "comments"],
  ["17-blog-reviews.data.ts", "postReviews"],
  ["17b-blog-review-helpful.data.ts", "postReviewHelpfulVotes"],
  ["18-blog-reactions.data.ts", "postReactions"],
] as const;

describe("seed manifest", () => {
  it("référence chaque dataset une seule fois, avec le bon export de schéma et un fichier existant", () => {
    for (const [dataFile, schemaExport] of expected) {
      const entries = seedManifest.filter((entry) => entry.dataFile === dataFile);
      expect(entries, dataFile).toHaveLength(1);
      expect(entries[0].schemaExport).toBe(schemaExport);
      expect(existsSync(resolve(dataDir, dataFile))).toBe(true);
      expect((schema as Record<string, unknown>)[schemaExport]).toBeDefined();
    }
    expect(seedManifest).toHaveLength(expected.length);
    expect(new Set(seedManifest.map((entry) => entry.dataFile)).size).toBe(seedManifest.length);
  });

  it("utilise des noms de fichiers conformes au pattern NNN-nom.data.ts", () => {
    for (const entry of seedManifest) {
      expect(entry.dataFile).toMatch(/^\d+[a-z]?-[a-z][a-z0-9-]*\.data\.ts$/);
      expect(entry.schemaExport).toBeTruthy();
    }
  });

  it("respecte l'ordre des dépendances de clés étrangères", () => {
    const position = new Map(seedManifest.map((entry, index) => [entry.schemaExport, index]));
    expect(position.get("user")!).toBeLessThan(position.get("blogPosts")!);
    expect(position.get("blogCategories")!).toBeLessThan(position.get("blogCategoryTranslations")!);
    expect(position.get("blogCategories")!).toBeLessThan(position.get("blogPostCategories")!);
    expect(position.get("blogPosts")!).toBeLessThan(position.get("blogPostTranslations")!);
    expect(position.get("blogPosts")!).toBeLessThan(position.get("comments")!);
    expect(position.get("blogPosts")!).toBeLessThan(position.get("postReviews")!);
    expect(position.get("postReviews")!).toBeLessThan(position.get("postReviewHelpfulVotes")!);
    expect(position.get("blogPosts")!).toBeLessThan(position.get("postReactions")!);
    expect(position.get("user")!).toBeLessThan(position.get("postReactions")!);
  });

  it("fournit les quatre langues pour chaque article et chaque rubrique", () => {
    const locales = ["fr", "en", "ar", "zh"];
    const postsPerLocale = new Map<string, Set<string>>();
    for (const row of postTranslations) {
      const set = postsPerLocale.get(row.postId) ?? new Set<string>();
      set.add(row.locale);
      postsPerLocale.set(row.postId, set);
    }
    expect(postsPerLocale.size).toBe(4);
    for (const set of postsPerLocale.values()) {
      expect([...set].sort()).toEqual([...locales].sort());
    }

    const categoriesPerLocale = new Map<string, Set<string>>();
    for (const row of categoryTranslations) {
      const set = categoriesPerLocale.get(row.categoryId) ?? new Set<string>();
      set.add(row.locale);
      categoriesPerLocale.set(row.categoryId, set);
    }
    expect(categoriesPerLocale.size).toBe(3);
    for (const set of categoriesPerLocale.values()) {
      expect([...set].sort()).toEqual([...locales].sort());
    }
  });

  it("produit des titres SEO de 60 à 80 caractères une fois le nom du site ajouté", () => {
    for (const row of postTranslations.filter((row) => row.locale === "fr" || row.locale === "en")) {
      // La page détail ajoute « — Les Rochers Blancs » au metaTitle.
      const rendered = `${row.metaTitle} — Les Rochers Blancs`;
      expect(rendered.length, row.metaTitle).toBeGreaterThanOrEqual(60);
      expect(rendered.length, row.metaTitle).toBeLessThanOrEqual(80);
      expect(row.metaTitle).not.toContain("Rochers Blancs");
      expect(row.metaDescription.length).toBeLessThanOrEqual(170);
      expect(row.content).toContain(`](/${row.locale}/blog/`);
    }
  });
});
