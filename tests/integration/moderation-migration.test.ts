import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertModerationTransition, MODERATION_STATES } from "@/core/moderation";
import { createBlogLoaders } from "@/modules/blog/loaders";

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
let read: ReturnType<typeof createBlogLoaders>;

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  sql = postgres(testUrl.toString(), { max: 1 });

  // Apply the single init migration; no historical filenames are referenced.
  const root = path.resolve(process.cwd(), "drizzle");
  for (const file of fs.readdirSync(root).filter((f) => f.endsWith(".sql")).sort()) {
    const content = fs.readFileSync(path.join(root, file), "utf8");
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await sql.unsafe(statement);
    }
  }

  await sql`INSERT INTO blog_posts (slug, is_published, published_at)
    VALUES ('moderation-final-state', true, now())`;
  const [post] = await sql`SELECT id FROM blog_posts WHERE slug = 'moderation-final-state'`;

  // Seed final-state comments directly — no legacy is_approved/is_rejected columns.
  await sql`INSERT INTO comments (post_id, author_name, author_email, content, moderation_state)
    VALUES
      (${post.id}, 'Approved', 'a@example.test', 'ok', 'approved'),
      (${post.id}, 'Rejected', 'r@example.test', 'no', 'rejected'),
      (${post.id}, 'Pending', 'p@example.test', 'wait', 'pending')`;

  read = createBlogLoaders(drizzle(sql) as never);
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("moderation final state", () => {
  it("stores moderation_state directly, with no legacy boolean columns", async () => {
    const rows = await sql`SELECT author_name, moderation_state FROM comments ORDER BY author_name`;
    expect(rows.map((r) => [r.author_name, r.moderation_state])).toEqual([
      ["Approved", "approved"],
      ["Pending", "pending"],
      ["Rejected", "rejected"],
    ]);

    const columns = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'comments'`;
    const names = columns.map((c) => c.column_name);
    expect(names).toContain("moderation_state");
    expect(names).not.toContain("is_approved");
    expect(names).not.toContain("is_rejected");

    const labels = await sql`
      SELECT e.enumlabel
      FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'moderation_state'
      ORDER BY e.enumsortorder
    `;
    expect(labels.map((l) => l.enumlabel)).toEqual([...MODERATION_STATES]);
  });

  it("exposes only approved comments publicly", async () => {
    const visible = await read.listApprovedComments("moderation-final-state");
    expect(visible.map((c) => c.authorName)).toEqual(["Approved"]);
  });

  it("allows only the transitions defined by the moderation domain", async () => {
    const adminActor = { role: "admin" };
    expect(() => assertModerationTransition("pending", "approved", adminActor)).not.toThrow();
    expect(() => assertModerationTransition("pending", "rejected", adminActor)).not.toThrow();
    expect(() => assertModerationTransition("approved", "rejected", adminActor)).not.toThrow();
    expect(() => assertModerationTransition("rejected", "approved", adminActor)).not.toThrow();
  });

  it("rejects disallowed transitions and non-admin actors", async () => {
    expect(() => assertModerationTransition("pending", "pending", { role: "admin" })).toThrow();
    expect(() => assertModerationTransition("approved", "approved", { role: "admin" })).toThrow();
    expect(() => assertModerationTransition("pending", "approved", { role: "user" })).toThrow();
    expect(() => assertModerationTransition("pending", "approved", {})).toThrow();
  });
});
