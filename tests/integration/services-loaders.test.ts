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

  await client`INSERT INTO services (slug, is_active, sort_order)
    VALUES ('first', true, 2), ('second', true, 1), ('hidden', false, 0)`;
  const rows = await client`SELECT id, slug FROM services`;
  const idOf = (slug: string) => rows.find((row) => row.slug === slug)!.id;
  await client`INSERT INTO service_translations (service_id, locale, name)
    VALUES
      (${idOf('first')}, 'fr', 'Premier'),
      (${idOf('second')}, 'fr', 'Deuxième'),
      (${idOf('second')}, 'en', 'Second')`;

  read = createServicesLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("public services loader", () => {
  it("returns only active services in configured order", async () => {
    const services = await read.listPublicServices("fr");
    expect(services.map((service) => [service.slug, service.name])).toEqual([
      ["second", "Deuxième"],
      ["first", "Premier"],
    ]);
  });

  it("falls back to the default locale on detail", async () => {
    const service = await read.getPublicServiceBySlug("first", "en");
    expect(service?.name).toBe("Premier");
  });

  it("never returns an inactive service", async () => {
    expect(await read.getPublicServiceBySlug("hidden", "fr")).toBeNull();
  });
});
