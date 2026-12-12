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
const dbName = `lrbc_reactions_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let read: ReturnType<typeof createBlogLoaders>;
let postId: string;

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

  await client`INSERT INTO "user" (id, name, email) VALUES ('u1', 'Alice', 'alice@example.test'), ('u2', 'Bob', 'bob@example.test')`;
  await client`INSERT INTO blog_posts (slug, is_published, published_at) VALUES ('reaction-post', true, now())`;
  const [post] = await client`SELECT id FROM blog_posts WHERE slug = 'reaction-post'`;
  postId = post.id;

  read = createBlogLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("blog reactions", () => {
  it("autorise une seule réaction par compte et par article", async () => {
    await client`INSERT INTO post_reactions (post_id, user_id, reaction_type) VALUES (${postId}, 'u1', 'LOVE')`;
    await expect(
      client`INSERT INTO post_reactions (post_id, user_id, reaction_type) VALUES (${postId}, 'u1', 'LIKE')`,
    ).rejects.toThrow();
    expect(await read.getViewerReaction(postId, "u1")).toBe("LOVE");
  });

  it("remplace la réaction précédente quand le compte change d'avis", async () => {
    await client`DELETE FROM post_reactions WHERE post_id = ${postId} AND user_id = 'u1'`;
    await client`INSERT INTO post_reactions (post_id, user_id, reaction_type) VALUES (${postId}, 'u1', 'LIKE')`;
    expect(await read.getViewerReaction(postId, "u1")).toBe("LIKE");
  });

  it("compte les réactions par type et ignore les visiteurs anonymes", async () => {
    await client`INSERT INTO post_reactions (post_id, user_id, reaction_type) VALUES (${postId}, 'u2', 'LIKE')`;
    expect(await read.listReactionCounts(postId)).toEqual({ LIKE: 2 });
    expect(await read.getViewerReaction(postId, undefined)).toBeNull();
    expect(await read.getViewerReaction(postId, "inconnu")).toBeNull();
  });

  it("ne laisse pas réagir à un article inexistant", async () => {
    await expect(
      client`INSERT INTO post_reactions (post_id, user_id, reaction_type)
        VALUES ('00000000-0000-4000-8000-000000000000', 'u1', 'LIKE')`,
    ).rejects.toThrow();
  });
});
