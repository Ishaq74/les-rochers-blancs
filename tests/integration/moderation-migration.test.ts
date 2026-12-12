import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_moderation_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let sql: ReturnType<typeof postgres>;

async function apply(file: string) {
  const content = fs.readFileSync(path.resolve(process.cwd(), "drizzle", file), "utf8");
  for (const statement of content.split(/-->\s*statement-breakpoint/)) {
    if (statement.trim()) await sql.unsafe(statement);
  }
}

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  sql = postgres(testUrl.toString(), { max: 1 });

  const files = fs.readdirSync(path.resolve(process.cwd(), "drizzle"))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files.filter((f) => f < "0007_moderation_state.sql")) await apply(file);

  await sql`INSERT INTO blog_posts (slug) VALUES ('moderation-migration-test')`;
  const [post] = await sql`SELECT id FROM blog_posts WHERE slug = 'moderation-migration-test'`;
  await sql`INSERT INTO comments (post_id, author_name, author_email, content, is_approved, is_rejected)
    VALUES
      (${post.id}, 'Approved', 'a@example.test', 'ok', true, false),
      (${post.id}, 'Rejected', 'r@example.test', 'no', false, true),
      (${post.id}, 'Pending', 'p@example.test', 'wait', false, false)`;
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("moderation state migration", () => {
  it("converts the two booleans without losing existing comments", async () => {
    await apply("0007_moderation_state.sql");

    const rows = await sql`SELECT author_name, moderation_state FROM comments ORDER BY author_name`;
    expect(rows.map((r) => [r.author_name, r.moderation_state])).toEqual([
      ["Approved", "approved"],
      ["Pending", "pending"],
      ["Rejected", "rejected"],
    ]);
  });
});
