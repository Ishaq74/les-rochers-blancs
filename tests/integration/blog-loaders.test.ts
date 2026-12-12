import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBlogLoaders } from "@/modules/blog/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_read_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let read: ReturnType<typeof createBlogLoaders>;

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

  await client`INSERT INTO blog_posts (slug, is_published, published_at)
    VALUES ('with-en', true, now()), ('fr-only', true, now())`;
  const [withEn] = await client`SELECT id FROM blog_posts WHERE slug = 'with-en'`;
  const [frOnly] = await client`SELECT id FROM blog_posts WHERE slug = 'fr-only'`;
  await client`INSERT INTO blog_post_translations (post_id, locale, title)
    VALUES (${withEn.id}, 'fr', 'Bonjour'), (${withEn.id}, 'en', 'Hello'), (${frOnly.id}, 'fr', 'Autre')`;
  await client`INSERT INTO blog_categories (slug, is_active) VALUES ('travel', true)`;
  const [category] = await client`SELECT id FROM blog_categories WHERE slug = 'travel'`;
  await client`INSERT INTO blog_category_translations (category_id, locale, name)
    VALUES (${category.id}, 'fr', 'Voyage')`;
  await client`INSERT INTO blog_post_categories (post_id, category_id) VALUES (${withEn.id}, ${category.id})`;
  await client`INSERT INTO comments (post_id, author_name, author_email, content, moderation_state)
    VALUES
      (${withEn.id}, 'Publié', ' approved@example.test ', 'Visible', 'approved'),
      (${withEn.id}, 'En attente', 'pending@example.test', 'Invisible', 'pending'),
      (${withEn.id}, 'Rejeté', 'rejected@example.test', 'Invisible', 'rejected')`;

  read = createBlogLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("localized read model", () => {
  it("uses the requested locale and falls back to the default", async () => {
    const result = await read.listPublishedPosts({ locale: "en", page: 1, limit: 10 });
    const titles = result.items.map((item) => item.title).sort();
    expect(titles).toEqual(["Autre", "Hello"]);
  });

  it("treats LIKE wildcards as literal characters", async () => {
    const result = await read.listPublishedPosts({ locale: "fr", page: 1, limit: 10, search: "%" });
    expect(result.items).toHaveLength(0);
  });

  it("counts one view per public read", async () => {
    await read.getPublishedPostBySlug("with-en", "en");
    await read.getPublishedPostBySlug("with-en", "en");
    const [post] = await client`SELECT views_count FROM blog_posts WHERE slug = 'with-en'`;
    expect(post.views_count).toBe(2);
  });

  it("filters published posts by category slug", async () => {
    const result = await read.listPublishedPosts({
      locale: "fr",
      page: 1,
      limit: 10,
      categorySlug: "travel",
    });
    expect(result.items.map((item) => item.slug)).toEqual(["with-en"]);
  });

  it("falls back to the default category name", async () => {
    const categories = await read.listCategories("ar");
    expect(categories.map((item) => [item.slug, item.name])).toEqual([["travel", "Voyage"]]);
  });

  it("exposes only approved comments and never their email", async () => {
    const comments = await read.listApprovedComments("with-en");
    expect(comments).toHaveLength(1);
    expect(comments[0].authorName).toBe("Publié");
    expect(comments[0]).not.toHaveProperty("authorEmail");
  });
});
