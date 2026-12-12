import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBookingLoaders } from "@/modules/booking/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_booking_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let loaders: ReturnType<typeof createBookingLoaders>;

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
  await client`INSERT INTO site_settings (setting_key, setting_value, setting_type, category)
    VALUES ('booking_url', 'https://secure.reservit.com/fo/booking/2/476581', 'url', 'booking'),
           ('booking_url_en', 'https://secure.reservit.com/fo/booking/2/476581?lang=en', 'url', 'booking'),
           ('booking_sections', 'hero,rooms', 'text', 'booking')`;
  loaders = createBookingLoaders(drizzle(client));
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("booking loader", () => {
  it("uses the locale URL when present", async () => {
    const config = await loaders.getBooking("en");
    expect(config.url).toBe("https://secure.reservit.com/fo/booking/2/476581?lang=en");
    expect(config.sections).toEqual(["hero", "rooms"]);
  });

  it("falls back to the default URL for other locales", async () => {
    const config = await loaders.getBooking("ar");
    expect(config.url).toBe("https://secure.reservit.com/fo/booking/2/476581");
  });
});
