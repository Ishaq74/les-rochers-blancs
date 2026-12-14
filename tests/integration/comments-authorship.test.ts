import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Les handlers restent réels ; seul le module virtuel Astro est remplacé.
vi.mock("astro:actions", () => ({
  defineAction: (definition: unknown) => definition,
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
}));

import { createBlogActions } from "@/modules/blog/actions";
import { createBlogLoaders } from "@/modules/blog/loaders";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_comment_authors_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let database: ReturnType<typeof drizzle>;
let read: ReturnType<typeof createBlogLoaders>;
let actions: ReturnType<typeof createBlogActions>;
let postId: string;

type Action = {
  handler: (input: Record<string, unknown>, ctx: unknown) => Promise<unknown>;
};

const alice = { id: "u1", name: "Alice", email: "alice@example.test", role: "user" };
const bob = { id: "u2", name: "Bob", email: "bob@example.test", role: "user" };
const moderator = { id: "admin-1", name: "Admin", email: "admin@example.test", role: "admin" };
const ctx = (user?: typeof alice | typeof moderator) => ({ locals: { user } });
const submit = () => actions.submitComment as unknown as Action;
const edit = () => actions.editComment as unknown as Action;
const approve = () => actions.approveComment as unknown as Action;
const reject = () => actions.rejectComment as unknown as Action;

async function commentRow(id: string) {
  const [row] = await client`SELECT id, author_id, author_name, content, moderation_state
    FROM comments WHERE id = ${id}`;
  return row;
}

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

  await client`INSERT INTO "user" (id, name, email, role) VALUES
    ('u1', 'Alice', 'alice@example.test', 'user'),
    ('u2', 'Bob', 'bob@example.test', 'user'),
    ('admin-1', 'Admin', 'admin@example.test', 'admin')`;
  await client`INSERT INTO blog_posts (slug, is_published, published_at)
    VALUES ('comment-authorship', true, now())`;
  const [post] = await client`SELECT id FROM blog_posts WHERE slug = 'comment-authorship'`;
  postId = post.id;

  database = drizzle(client) as never;
  actions = createBlogActions(database);
  read = createBlogLoaders(database);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe('comment authorship against a real database', () => {
  it('refuses to write a comment from an anonymous visitor', async () => {
    await expect(submit().handler(
      { postId, content: 'Commentaire sans session', _honey: '' },
      ctx(),
    )).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    const [count] = await client`SELECT count(*)::int AS value FROM comments`;
    expect(count.value).toBe(0);
  });

  it('stores the author Account link supplied by the session', async () => {
    const result = await submit().handler(
      { postId, content: '  Un premier commentaire suffisamment long  ', _honey: '' },
      ctx(alice),
    ) as { id: string; status: string };

    expect(result.status).toBe('pending');
    const row = await commentRow(result.id);
    expect(row.author_id).toBe('u1');
    expect(row.author_name).toBe('Alice');
    expect(row.content).toBe('Un premier commentaire suffisamment long');
    expect(row.moderation_state).toBe('pending');
  });

  it('refuses an edit from another Account without changing the comment', async () => {
    const created = await submit().handler(
      { postId, content: 'Commentaire protégé suffisamment long', _honey: '' },
      ctx(alice),
    ) as { id: string };
    await expect(approve().handler({ id: created.id }, ctx(moderator))).resolves.toEqual({ success: true });

    await expect(edit().handler(
      { id: created.id, content: 'Tentative de modification par Bob' },
      ctx(bob),
    )).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const row = await commentRow(created.id);
    expect(row.author_id).toBe('u1');
    expect(row.content).toBe('Commentaire protégé suffisamment long');
    expect(row.moderation_state).toBe('approved');
  });

  it('returns an edited comment to pending and removes it from public visibility', async () => {
    const created = await submit().handler(
      { postId, content: 'Commentaire visible suffisamment long', _honey: '' },
      ctx(alice),
    ) as { id: string };
    await approve().handler({ id: created.id }, ctx(moderator));

    const before = await read.listApprovedComments('comment-authorship', 'u1');
    expect(before.find((comment) => comment.id === created.id)).toMatchObject({
      content: 'Commentaire visible suffisamment long',
      canEdit: true,
    });

    const edited = await edit().handler(
      { id: created.id, content: 'Version modifiée suffisamment longue' },
      ctx(alice),
    );
    expect(edited).toEqual({ id: created.id, status: 'pending' });
    expect((await commentRow(created.id)).moderation_state).toBe('pending');
    expect((await read.listApprovedComments('comment-authorship', 'u1'))
      .some((comment) => comment.id === created.id)).toBe(false);

    await expect(approve().handler({ id: created.id }, ctx(moderator))).resolves.toEqual({ success: true });
    const after = await read.listApprovedComments('comment-authorship', 'u1');
    expect(after.find((comment) => comment.id === created.id)).toMatchObject({
      content: 'Version modifiée suffisamment longue',
      canEdit: true,
    });
  });

  it('reads the injected database through the action seam', async () => {
    const list = actions.listBlogPosts as unknown as Action;

    const result = await list.handler(
      { page: 1, limit: 20, publishedOnly: false, search: '', categoryId: undefined },
      ctx(moderator),
    ) as { items: Array<{ slug: string }> };

    expect(result.items.map((item) => item.slug)).toEqual(['comment-authorship']);
  });

  it('keeps the moderator transitions and their admin guard intact', async () => {
    const created = await submit().handler(
      { postId, content: 'Commentaire modéré suffisamment long', _honey: '' },
      ctx(bob),
    ) as { id: string };

    await expect(approve().handler({ id: created.id }, ctx(alice))).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect((await commentRow(created.id)).moderation_state).toBe('pending');

    await expect(approve().handler({ id: created.id }, ctx(moderator))).resolves.toEqual({ success: true });
    expect((await commentRow(created.id)).moderation_state).toBe('approved');

    await expect(reject().handler({ id: created.id }, ctx(moderator))).resolves.toEqual({ success: true });
    expect((await commentRow(created.id)).moderation_state).toBe('rejected');

    await expect(approve().handler({ id: created.id }, ctx(moderator))).resolves.toEqual({ success: true });
    expect((await commentRow(created.id)).moderation_state).toBe('approved');
  });
});
