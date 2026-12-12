import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServicesLoaders } from "@/modules/services/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_services_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let read: ReturnType<typeof createServicesLoaders>;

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

  await client`INSERT INTO services (slug, is_active, sort_order) VALUES ('ski', true, 0), ('old', false, 1)`;
  const [ski] = await client`SELECT id FROM services WHERE slug = 'ski'`;
  await client`INSERT INTO service_translations (service_id, locale, name, description, content, meta_title, meta_description)
    VALUES
      (${ski.id}, 'fr', 'Ski', 'Pistes au Semnoz', '## Pistes\n\nDu ski.', 'Ski au Semnoz', 'Pistes et location au Semnoz'),
      (${ski.id}, 'en', 'Ski', 'Slopes in the Semnoz', '## Slopes\n\nSkiing.', 'Ski in the Semnoz', 'Slopes and rental in the Semnoz'),
      (${ski.id}, 'ar', 'تزلج', 'منحدرات في سيمونوز', NULL, NULL, NULL)`;

  read = createServicesLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("public services", () => {
  it("lisent uniquement les services actifs dans la langue demandée", async () => {
    const list = await read.listPublicServices("en");
    expect(list.map((item) => item.slug)).toEqual(["ski"]);
    expect(list[0].name).toBe("Ski");
  });

  it("exposent le contenu structuré et les métadonnées SEO", async () => {
    const service = await read.getPublicServiceBySlug("ski", "fr");
    expect(service).toMatchObject({
      name: "Ski",
      content: "## Pistes\n\nDu ski.",
      metaTitle: "Ski au Semnoz",
      metaDescription: "Pistes et location au Semnoz",
    });
  });

  it("rebasent le SEO sur le nom et la description quand les champs sont absents", async () => {
    const service = await read.getPublicServiceBySlug("ski", "ar");
    expect(service?.metaTitle).toBe("تزلج");
    expect(service?.metaDescription).toBe("منحدرات في سيمونوز");
    expect(service?.content).toBe("");
  });

  it("ne publient pas un service inactif", async () => {
    expect(await read.getPublicServiceBySlug("old", "fr")).toBeNull();
  });
});
