import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createReviewsLoaders } from "@/modules/reviews/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_reviews_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let read: ReturnType<typeof createReviewsLoaders>;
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
  await client`INSERT INTO blog_posts (slug, is_published, published_at) VALUES ('review-post', true, now())`;
  const [post] = await client`SELECT id FROM blog_posts WHERE slug = 'review-post'`;
  postId = post.id;
  await client`INSERT INTO post_reviews (post_id, author_id, rating, body, moderation_state)
    VALUES (${postId}, 'u1', 5, 'Excellent', 'approved'), (${postId}, 'u2', 4, 'En attente', 'pending')`;
  await client`INSERT INTO post_review_helpful_votes (review_id, user_id)
    SELECT id, 'u2' FROM post_reviews WHERE author_id = 'u1'`;
  await client`UPDATE blog_posts SET rating_average_100 = 500, rating_count = 1 WHERE id = ${postId}`;

  read = createReviewsLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("reviews", () => {
  it("rejects a second review from the same account", async () => {
    await expect(
      client`INSERT INTO post_reviews (post_id, author_id, rating) VALUES (${postId}, 'u1', 3)`,
    ).rejects.toThrow();
  });

  it("rejects a rating outside 1 to 5 in the database", async () => {
    await expect(
      client`INSERT INTO post_reviews (post_id, author_id, rating) VALUES (${postId}, 'u2', 6)`,
    ).rejects.toThrow();
  });

  it("keeps one helpful vote per account", async () => {
    await client`INSERT INTO post_review_helpful_votes (review_id, user_id)
      SELECT id, 'u2' FROM post_reviews WHERE author_id = 'u1'
      ON CONFLICT DO NOTHING`;
    const [{ value }] = await client`SELECT count(*)::int AS value FROM post_review_helpful_votes`;
    expect(value).toBe(1);
  });

  it("exposes only approved reviews with helpful counts", async () => {
    const reviews = await read.listApprovedReviews("post", "review-post");
    expect(reviews).toHaveLength(1);
    expect(reviews[0].rating).toBe(5);
    expect(reviews[0].helpfulCount).toBe(1);
  });

  it("filtre les avis d'administration par statut de modération", async () => {
    const all = await read.listAdminReviews({ status: "all" });
    expect(all.items).toHaveLength(2);

    const approved = await read.listAdminReviews({ status: "approved" });
    expect(approved.items.map((item) => item.body)).toEqual(["Excellent"]);

    const pending = await read.listAdminReviews({ status: "pending" });
    expect(pending.items.map((item) => item.body)).toEqual(["En attente"]);

    expect((await read.listAdminReviews({ status: "rejected" })).items).toHaveLength(0);
    expect((await read.listAdminPendingReviews()).items).toHaveLength(1);
    expect((await read.listAdminReviews({ status: "approved", search: "attente" })).items).toHaveLength(0);
  });

  it("reads the denormalised aggregate and recomputes it", async () => {
    expect(await read.getReviewStats("post", "review-post")).toEqual({ average100: 500, count: 1 });
    await client`UPDATE post_reviews SET moderation_state = 'approved' WHERE author_id = 'u2'`;
    expect(await read.recomputeAggregate("post", postId)).toEqual({ average100: 450, count: 2 });
  });
});
