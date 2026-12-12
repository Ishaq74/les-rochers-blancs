import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createGalleryLoaders } from "@/modules/gallery/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_gallery_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let read: ReturnType<typeof createGalleryLoaders>;

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  client = postgres(testUrl.toString(), { max: 1 });
  const root = path.resolve(process.cwd(), "drizzle");
  for (const file of fs.readdirSync(root).filter((f) => f.endsWith(".sql")).sort()) {
    const content = fs.readFileSync(path.join(root, file), "utf8");
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await client.unsafe(statement);
    }
  }

  await client`INSERT INTO gallery_images (id, section_key, image_url, alt_text, caption, sort_order)
    VALUES
      ('93000000-0000-4000-8000-000000000001', 'hotel', '/images/fallback/room-suite.jpg', 'Chambre FR', 'Légende FR', 0),
      ('93000000-0000-4000-8000-000000000002', 'hotel', '/images/fallback/season-summer.jpg', 'Terrasse FR', 'Légende terrasse', 1)`;
  await client`INSERT INTO gallery_image_translations (image_id, locale, alt_text, caption)
    VALUES
      ('93000000-0000-4000-8000-000000000001', 'fr', 'Chambre française', 'Légende française'),
      ('93000000-0000-4000-8000-000000000001', 'en', 'English room', 'English caption')`;

  read = createGalleryLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("localized gallery", () => {
  it("rend le texte alternatif dans la langue demandée", async () => {
    const [image] = await read.listPublicGallery("hotel", undefined, "en");
    expect(image.altText).toBe("English room");
    expect(image.caption).toBe("English caption");
  });

  it("revient au français pour une langue absente", async () => {
    const [image] = await read.listPublicGallery("hotel", undefined, "ar");
    expect(image.altText).toBe("Chambre française");
    expect(image.caption).toBe("Légende française");
  });

  it("utilise les champs bruts quand aucune traduction n'existe", async () => {
    const images = await read.listPublicGallery("hotel", undefined, "de");
    const raw = images.find((image) => image.id.endsWith("002"));
    expect(raw?.altText).toBe("Terrasse FR");
    expect(raw?.caption).toBe("Légende terrasse");
  });

  it("expose les traductions au panneau d'administration", async () => {
    const images = await read.listAdminGallery("hotel");
    const first = images.find((image) => image.id.endsWith("001"));
    expect(first?.translations?.map((item) => item.locale).sort()).toEqual(["en", "fr"]);
    expect(first?.translations?.find((item) => item.locale === "en")?.altText).toBe("English room");
  });

  it("garde les images par défaut pour une section vide", async () => {
    const images = await read.listPublicGallery("restaurant", undefined, "fr");
    expect(images.length).toBeGreaterThan(0);
    expect(images[0].id).toMatch(/^default-/);
  });
});
