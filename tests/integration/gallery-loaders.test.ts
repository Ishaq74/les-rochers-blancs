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

  await client`INSERT INTO gallery_images (section_key, image_url, alt_text, sort_order, is_active)
    VALUES ('hotel', '/h2.jpg', 'Deuxième', 2, true),
           ('hotel', '/h1.jpg', 'Première', 1, true),
           ('hotel', '/hidden.jpg', 'Cachée', 0, false),
           ('restaurant', '/r1.jpg', 'Restaurant', 1, true)`;
  await client`INSERT INTO gallery_images (section_key, entity_id, image_url, sort_order, is_active)
    VALUES ('rooms', '11111111-1111-4111-8111-111111111111'::uuid, '/room-a.jpg', 1, true),
           ('rooms', '22222222-2222-4222-8222-222222222222'::uuid, '/room-b.jpg', 1, true)`;

  read = createGalleryLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("gallery loaders", () => {
  it("returns only active images in configured order", async () => {
    const images = await read.listPublicGallery('hotel');
    expect(images.map((image) => [image.imageUrl, image.sortOrder])).toEqual([
      ['/h1.jpg', 1],
      ['/h2.jpg', 2],
    ]);
  });

  it("scopes images to one entity", async () => {
    const images = await read.listPublicGallery('rooms', '11111111-1111-4111-8111-111111111111');
    expect(images.map((image) => image.imageUrl)).toEqual(['/room-a.jpg']);
  });

  it("returns default media for an empty gallery", async () => {
    const images = await read.listPublicGallery('unknown-section');
    expect(images.length).toBeGreaterThan(0);
    expect(images.every((image) => image.imageUrl.startsWith('/images/fallback/'))).toBe(true);
  });
});
