import { readFile, readdir, rm, stat } from 'node:fs/promises';
import fs from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => {
  // `@/core/uploads` reads this at import time; a unique relative directory
  // keeps the real upload path isolated from `storage/uploads`.
  const uploadsDir = `.tmp-deep-uploads-${Date.now()}`;
  process.env.UPLOADS_DIR = uploadsDir;
  const state: { db: ReturnType<typeof drizzle> | undefined } = { db: undefined };
  const db = new Proxy({}, {
    get(_target, property: string | symbol) {
      const real = state.db as unknown as Record<string | symbol, unknown> | undefined;
      const value = real?.[property];
      return typeof value === 'function' && real ? value.bind(real) : value;
    },
  });
  return { state, db, uploadsDir };
});

vi.mock('astro:actions', () => ({
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: harness.db }));

import { findStoredUploadAbsolutePath, getUploadsRoot, resolveUploadAbsolutePath } from '@/core/uploads';
import { media } from '@/db/schema';
import { createMediaLoaders } from '@/modules/media/loaders';
import { mediaActions, UPLOAD_FILES_FIELD } from '@/modules/media/actions';
import { GET } from '@/pages/uploads/[...path]';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required for integration tests');
const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_media_deep_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let sql: ReturnType<typeof postgres>;
let loaders: ReturnType<typeof createMediaLoaders>;

type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<any> };
const adminCtx = { locals: { user: { id: 'admin-1', role: 'admin' } } } as never;

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=',
  'base64',
);

async function countMedia(): Promise<number> {
  const [row] = await sql`SELECT count(*)::int AS total FROM media`;
  return row.total as number;
}

async function upload(files: File[], folder = 'general', altText?: string) {
  return (mediaActions.uploadMedia as Action).handler({
    [UPLOAD_FILES_FIELD]: files, folder, altText,
  }, adminCtx);
}

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  sql = postgres(testUrl.toString(), { max: 1 });
  const root = path.resolve(process.cwd(), 'drizzle');
  for (const file of fs.readdirSync(root).filter((f) => f.endsWith('.sql')).sort()) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await sql.unsafe(statement);
    }
  }
  harness.state.db = drizzle(sql);
  loaders = createMediaLoaders(drizzle(sql));
  // `media.uploaded_by` has a foreign key to `user.id`; the admin who uploads
  // must exist in the real database.
  await sql`INSERT INTO "user" (id, name, email)
    VALUES ('admin-1', 'Admin Test', 'admin.media@example.test')`;
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
  await rm(getUploadsRoot(), { recursive: true, force: true });
});

describe('real file upload on a disposable database', () => {
  it('accepts a real multipart File, persists its bytes and serves them through the media seam', async () => {
    const file = new File([PNG], 'chambre.png', { type: 'image/png' });
    const parsed = (mediaActions.uploadMedia as unknown as { input: { safeParse: (v: unknown) => { success: boolean } } })
      .input.safeParse({ [UPLOAD_FILES_FIELD]: [file], folder: 'rooms', altText: 'Chambre test' });
    expect(parsed.success).toBe(true);

    const before = await countMedia();
    const result = await upload([file], 'rooms', 'Chambre test');
    expect(result.rejected).toEqual([]);
    expect(result.uploaded).toHaveLength(1);
    expect(result.uploaded[0].filename).toBe('chambre.png');
    expect(result.uploaded[0].fileUrl).toMatch(/^\/uploads\/rooms\/[0-9a-f-]+\.png$/);
    expect(await countMedia()).toBe(before + 1);

    const [row] = await sql`SELECT * FROM media WHERE original_filename = 'chambre.png'`;
    expect(Boolean(row)).toBe(true);
    expect(row.file_type).toBe('image/png');
    expect(row.file_size).toBe(PNG.byteLength);
    expect(row.alt_text).toBe('Chambre test');
    expect(row.uploaded_by).toBe('admin-1');
    expect(row.file_url).toBe(result.uploaded[0].fileUrl);

    // The bytes really landed on disk at the path recorded in the DB.
    const absolute = await findStoredUploadAbsolutePath(row.file_path as string);
    expect(Boolean(absolute)).toBe(true);
    expect(absolute).toBe(resolveUploadAbsolutePath(row.file_path as string));
    expect((await stat(absolute!)).size).toBe(PNG.byteLength);
    expect(Buffer.compare(await readFile(absolute!), PNG)).toBe(0);

    // Read them back through the actual public upload route (the media seam).
    const response = await GET({
      params: { path: row.file_path as string },
      url: new URL(`http://localhost${row.file_url as string}`),
    } as never);
    expect(response.status).toBe(200);
    expect(Buffer.compare(Buffer.from(await response.arrayBuffer()), PNG)).toBe(0);

    const listed = await loaders.listAdminMedia({ folder: 'rooms' });
    expect(listed.items.some((item) => item.id === row.id)).toBe(true);
  });

  it('rejects a forbidden type and an oversized file without persisting either', async () => {
    const before = await countMedia();
    const filesBefore = (await readdir(getUploadsRoot())).length;

    const valid = new File([PNG], 'menu.png', { type: 'image/png' });
    const wrongType = new File([PNG], 'notes.txt', { type: 'text/plain' });
    const oversized = new File([Buffer.alloc(11 * 1024 * 1024, 7)], 'gros.png', { type: 'image/png' });
    const result = await upload([valid, wrongType, oversized], 'general');

    expect(result.uploaded.map((item) => item.filename)).toEqual(['menu.png']);
    expect(result.rejected.map((item) => item.filename)).toEqual(['notes.txt', 'gros.png']);
    expect(result.rejected[0].reason).toContain('text/plain');
    expect(result.rejected[1].reason).toContain('10MB');
    expect(await countMedia()).toBe(before + 1);
    expect((await readdir(getUploadsRoot())).length).toBe(filesBefore + 1);

    const [wrongRow] = await sql`SELECT count(*)::int AS total FROM media WHERE original_filename IN ('notes.txt', 'gros.png')`;
    expect(wrongRow.total).toBe(0);
  });

  it('blocks deletion of a referenced file and allows it once the reference is gone', async () => {
    const [row] = await sql`SELECT * FROM media WHERE original_filename = 'chambre.png'`;
    const id = row.id as string;

    await sql`INSERT INTO cms_content (section_key, locale, field_key, content)
      VALUES ('test_reference', 'fr', 'body', ${`Voir ${row.file_url}`})`;

    const blocked = await (mediaActions.deleteMedia as Action).handler({ id }, adminCtx)
      .then(() => null)
      .catch((error: { code?: string; message?: string }) => error);
    expect(blocked?.code).toBe('BAD_REQUEST');
    expect(blocked?.message).toContain('CMS content');
    expect(Boolean(await findStoredUploadAbsolutePath(row.file_path as string))).toBe(true);
    const [stillThere] = await sql`SELECT count(*)::int AS total FROM media WHERE id = ${id}`;
    expect(stillThere.total).toBe(1);

    await sql`DELETE FROM cms_content WHERE section_key = 'test_reference'`;
    await (mediaActions.deleteMedia as Action).handler({ id }, adminCtx);
    const [gone] = await sql`SELECT count(*)::int AS total FROM media WHERE id = ${id}`;
    expect(gone.total).toBe(0);
    expect(await findStoredUploadAbsolutePath(row.file_path as string)).toBeNull();
  });
});
