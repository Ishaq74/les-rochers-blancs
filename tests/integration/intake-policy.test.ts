import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPostgresCounterStore } from "@/core/intake-policy";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_intake_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let store: ReturnType<typeof createPostgresCounterStore>;

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  client = postgres(testUrl.toString(), { max: 4 });

  const root = path.resolve(process.cwd(), "drizzle");
  for (const file of fs.readdirSync(root).filter((f) => f.endsWith(".sql")).sort()) {
    const content = fs.readFileSync(path.join(root, file), "utf8");
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await client.unsafe(statement);
    }
  }

  const db = drizzle(client);
  store = createPostgresCounterStore((query) => db.execute(query) as Promise<unknown[]>);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("postgres counter store", () => {
  it("increments atomically and resets on a new window", async () => {
    const key = `contact:198.51.100.7:${Date.now()}`;
    const now = 1_700_000_000_000;

    const counts = await Promise.all([
      store.hit(key, now, 60_000),
      store.hit(key, now, 60_000),
      store.hit(key, now, 60_000),
    ]);

    expect([...counts].sort()).toEqual([1, 2, 3]);
    expect(await store.hit(key, now + 60_000, 60_000)).toBe(1);
  });
});
