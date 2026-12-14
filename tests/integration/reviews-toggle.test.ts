import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  castHelpfulVoteFor,
  deleteReviewFor,
  toggleHelpfulVoteFor,
  withdrawHelpfulVoteFor,
} from "@/modules/reviews/actions/writes";
import { createReviewsLoaders } from "@/modules/reviews/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_reviews_toggle_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let read: ReturnType<typeof createReviewsLoaders>;
let aliceReview: string;
let bobReview: string;
let postId: string;

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  client = postgres(testUrl.toString(), { max: 1 });
  const root = path.resolve(process.cwd(), "drizzle");
  for (const file of fs.readdirSync(root).filter((file) => file.endsWith(".sql")).sort()) {
    const content = fs.readFileSync(path.join(root, file), "utf8");
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await client.unsafe(statement);
    }
  }

  await client`INSERT INTO "user" (id, name, email) VALUES
    ('alice', 'Alice', 'alice@example.test'),
    ('bob', 'Bob', 'bob@example.test'),
    ('carol', 'Carol', 'carol@example.test')`;
  await client`INSERT INTO blog_posts (slug, is_published, published_at)
    VALUES ('toggle-post', true, now())`;
  const [post] = await client`SELECT id FROM blog_posts WHERE slug = 'toggle-post'`;
  postId = post.id;
  await client`INSERT INTO post_reviews (post_id, author_id, rating, body, moderation_state)
    VALUES (${postId}, 'alice', 5, 'Excellent', 'approved'),
           (${postId}, 'bob', 3, 'Correct', 'approved'),
           (${postId}, 'carol', 4, 'En attente', 'pending')`;
  const rows = await client`SELECT id, author_id FROM post_reviews ORDER BY author_id`;
  aliceReview = rows.find((row) => row.author_id === "alice").id;
  bobReview = rows.find((row) => row.author_id === "bob").id;
  await client`UPDATE blog_posts SET rating_average_100 = 400, rating_count = 2 WHERE id = ${postId}`;

  read = createReviewsLoaders(drizzle(client) as never);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

async function helpfulCount() {
  const reviews = await read.listApprovedReviews("post", "toggle-post");
  return reviews.find((review) => review.id === aliceReview)?.helpfulCount ?? -1;
}

describe("reviews helpful vote toggle", () => {
  it("inserts a vote, then withdraws it and reports the exact count", async () => {
    expect(await castHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob"))
      .toEqual({ voted: true, helpfulCount: 1 });
    expect(await helpfulCount()).toBe(1);

    expect(await toggleHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob"))
      .toEqual({ voted: false, helpfulCount: 0 });
    expect(await helpfulCount()).toBe(0);
  });

  it("keeps a single vote when the same Account casts twice", async () => {
    expect(await castHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob"))
      .toEqual({ voted: true, helpfulCount: 1 });
    expect(await castHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob"))
      .toEqual({ voted: true, helpfulCount: 1 });
    expect(await helpfulCount()).toBe(1);
  });

  it("never withdraws another Account's vote", async () => {
    // Bob's vote from the previous test remains. Carol cannot remove it.
    expect(await withdrawHelpfulVoteFor(drizzle(client) as never, aliceReview, "carol"))
      .toEqual({ voted: false, helpfulCount: 1 });
    expect((await read.listApprovedReviews("post", "toggle-post", "bob"))[0].viewerHasVoted).toBe(true);
    expect((await read.listApprovedReviews("post", "toggle-post", "carol"))[0].viewerHasVoted).toBe(false);

    expect(await toggleHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob"))
      .toEqual({ voted: false, helpfulCount: 0 });
  });

  it("keeps the rating aggregate stable when votes change", async () => {
    await castHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob");
    expect(await read.getReviewStats("post", "toggle-post")).toEqual({ average100: 400, count: 2 });
    await toggleHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob");
    expect(await read.getReviewStats("post", "toggle-post")).toEqual({ average100: 400, count: 2 });
  });

  it("deletes a review, cascades its votes and recomputes the aggregate", async () => {
    await castHelpfulVoteFor(drizzle(client) as never, aliceReview, "bob");
    expect(await deleteReviewFor(drizzle(client) as never, aliceReview, postId))
      .toEqual({ success: true });

    const remaining = await read.listApprovedReviews("post", "toggle-post");
    expect(remaining.map((review) => review.id)).toEqual([bobReview]);
    expect(await read.getReviewStats("post", "toggle-post")).toEqual({ average100: 300, count: 1 });
    expect((await read.listAdminHelpfulVotes()).items).toHaveLength(0);
  });

  it("rejects deletion of a missing review or a mismatched target", async () => {
    await expect(deleteReviewFor(drizzle(client) as never, bobReview, "11111111-1111-4111-8111-111111111111"))
      .rejects.toThrow(/not found/i);
    await expect(deleteReviewFor(drizzle(client) as never, "11111111-1111-4111-8111-111111111111", postId))
      .rejects.toThrow(/not found/i);
  });
});
