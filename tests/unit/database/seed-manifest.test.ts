import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import * as schema from "@/db/schema";
import { seedManifest } from "@/database/data/manifest";
import users from "@/database/data/01-users.data";
import settings from "@/database/data/02-site-settings.data";
import services from "@/database/data/03-services.data";
import serviceTranslations from "@/database/data/03b-service-translations.data";
import galleryImages from "@/database/data/04-gallery-images.data";
import galleryImageTranslations from "@/database/data/04b-gallery-image-translations.data";
import categories from "@/database/data/11-blog-categories.data";
import categoryTranslations from "@/database/data/11b-blog-category-translations.data";
import posts from "@/database/data/13-blog-posts.data";
import postTranslations from "@/database/data/13b-blog-post-translations.data";
import postCategories from "@/database/data/14-blog-post-categories.data";
import comments from "@/database/data/16-blog-comments.data";
import reviews from "@/database/data/17-blog-reviews.data";
import helpfulVotes from "@/database/data/17b-blog-review-helpful.data";
import reactions from "@/database/data/18-blog-reactions.data";

const datasets: Record<string, Record<string, unknown>[]> = {
  "01-users.data.ts": users as Record<string, unknown>[],
  "02-site-settings.data.ts": settings as Record<string, unknown>[],
  "03-services.data.ts": services as Record<string, unknown>[],
  "03b-service-translations.data.ts": serviceTranslations as Record<string, unknown>[],
  "04-gallery-images.data.ts": galleryImages as Record<string, unknown>[],
  "04b-gallery-image-translations.data.ts": galleryImageTranslations as Record<string, unknown>[],
  "11-blog-categories.data.ts": categories as Record<string, unknown>[],
  "11b-blog-category-translations.data.ts": categoryTranslations as Record<string, unknown>[],
  "13-blog-posts.data.ts": posts as Record<string, unknown>[],
  "13b-blog-post-translations.data.ts": postTranslations as Record<string, unknown>[],
  "14-blog-post-categories.data.ts": postCategories as Record<string, unknown>[],
  "16-blog-comments.data.ts": comments as Record<string, unknown>[],
  "17-blog-reviews.data.ts": reviews as Record<string, unknown>[],
  "17b-blog-review-helpful.data.ts": helpfulVotes as Record<string, unknown>[],
  "18-blog-reactions.data.ts": reactions as Record<string, unknown>[],
};

type ColumnMeta = { notNull: boolean; hasDefault: boolean };

function columnsOf(tableExport: string): Map<string, ColumnMeta> {
  const table = (schema as Record<string, unknown>)[tableExport] as Record<string, unknown>;
  const columns = new Map<string, ColumnMeta>();
  for (const [key, value] of Object.entries(table)) {
    if (value && typeof value === "object" && "name" in value && "notNull" in value) {
      columns.set(key, value as ColumnMeta);
    }
  }
  return columns;
}

const dataDir = resolve(process.cwd(), "src/database/data");
const expected = [
  ["01-users.data.ts", "user"],
  ["02-site-settings.data.ts", "siteSettings"],
  ["03-services.data.ts", "services"],
  ["03b-service-translations.data.ts", "serviceTranslations"],
  ["04-gallery-images.data.ts", "galleryImages"],
  ["04b-gallery-image-translations.data.ts", "galleryImageTranslations"],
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

  it("n'insère que des colonnes réelles et fournit toutes les colonnes obligatoires", () => {
    for (const entry of seedManifest) {
      const columns = columnsOf(entry.schemaExport);
      expect(columns.size, entry.schemaExport).toBeGreaterThan(0);
      const rows = datasets[entry.dataFile];
      expect(rows?.length, entry.dataFile).toBeGreaterThan(0);

      rows.forEach((row, index) => {
        const at = `${entry.dataFile}[${index}]`;
        for (const key of Object.keys(row)) {
          expect(columns.has(key), `${at}: colonne inconnue "${key}"`).toBe(true);
        }
        for (const [key, column] of columns) {
          if (column.notNull && !column.hasDefault) {
            expect(row[key], `${at}: colonne obligatoire "${key}" absente`).toBeDefined();
          }
        }
      });
    }
  });

  it("référence chaque fichier de données et garde les données hors des runners", () => {
    const files = readdirSync(dataDir)
      .filter((file) => /^\d+[a-z]?-[a-z][a-z0-9-]*\.data\.ts$/.test(file))
      .sort();
    expect(files).toEqual(files.filter((file) => seedManifest.some((entry) => entry.dataFile === file)));
    expect(files).toHaveLength(seedManifest.length);

    const scriptsDir = resolve(process.cwd(), "scripts");
    const scripts = readdirSync(scriptsDir).filter((file) => /\.(ts|mjs)$/.test(file));
    const runners = scripts.filter((file) => /^seed-.*\.ts$/.test(file));
    for (const runner of runners) {
      const source = readFileSync(resolve(scriptsDir, runner), "utf8");
      expect(source, `${runner} doit lire le manifest, pas embarquer de données`).toMatch(
        /from\s+["'][^"']*database\/data\/manifest["']/,
      );
    }

    // Verrou : aucun nouveau script ne doit insérer de données en dur.
    // seed.ts est la dette historique (issue #28), create-admin.ts provisionne
    // un compte depuis l'environnement, seed-manifest.ts est le runner générique.
    const inserting = scripts.filter((file) =>
      /\.insert\(/.test(readFileSync(resolve(scriptsDir, file), "utf8")),
    ).sort();
    expect(inserting).toEqual(["create-admin.ts", "seed-manifest.ts", "seed.ts"]);
  });

  it("couvre les quatre langues et le cocon des prestations", () => {
    const locales = ["fr", "en", "ar", "zh"];
    const perService = new Map<string, Set<string>>();
    for (const row of serviceTranslations) {
      const set = perService.get(row.serviceId) ?? new Set<string>();
      set.add(row.locale);
      perService.set(row.serviceId, set);
    }
    expect(perService.size).toBe(4);
    for (const set of perService.values()) {
      expect([...set].sort()).toEqual([...locales].sort());
    }
    for (const row of serviceTranslations.filter((row) => row.locale === "fr" || row.locale === "en")) {
      const rendered = `${row.metaTitle} — Les Rochers Blancs`;
      expect(rendered.length, row.metaTitle).toBeGreaterThanOrEqual(60);
      expect(rendered.length, row.metaTitle).toBeLessThanOrEqual(80);
      expect(row.metaTitle).not.toContain("Rochers Blancs");
      expect(row.content).toContain("](/" + row.locale + "/services/");
      expect(row.content).toContain("](/" + row.locale + "/blog/");
      expect(row.content).toContain("## ");
    }
  });

  it("fournit un texte alternatif dans les quatre langues pour chaque photo", () => {
    const locales = ["fr", "en", "ar", "zh"];
    const perImage = new Map<string, Set<string>>();
    for (const row of galleryImageTranslations) {
      const set = perImage.get(row.imageId) ?? new Set<string>();
      set.add(row.locale);
      perImage.set(row.imageId, set);
      expect(row.altText.length, `${row.imageId}/${row.locale}`).toBeGreaterThan(2);
    }
    expect(perImage.size).toBe(galleryImages.length);
    for (const set of perImage.values()) {
      expect([...set].sort()).toEqual([...locales].sort());
    }
  });
});
