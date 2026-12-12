import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_test_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let sql: ReturnType<typeof postgres>;

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  sql = postgres(testUrl.toString(), { max: 1 });

  const root = path.resolve(process.cwd(), "drizzle");
  const files = fs.readdirSync(root).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const content = fs.readFileSync(path.join(root, file), "utf8");
    const statements = content
      .split(/-->\s*statement-breakpoint/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await sql.unsafe(statement);
    }
  }
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("migrations on a fresh database", () => {
  it("creates the tables the site reads", async () => {
    const rows = await sql`select table_name from information_schema.tables where table_schema = 'public'`;
    const names = rows.map((row) => row.table_name);
    for (const table of ["blog_posts", "services", "comments", "media", "gallery_images", "pages"]) {
      expect(names).toContain(table);
    }
  });

  it("applies the state column added by the repaired migration", async () => {
    const rows = await sql`select column_name from information_schema.columns where table_name = 'page_sections'`;
    const names = rows.map((row) => row.column_name);
    expect(names).toContain("page_slug");
  });
});
