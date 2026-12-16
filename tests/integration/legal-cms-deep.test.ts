import fs from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * The content actions and loaders use the module-level `db` seam (not an
 * injected database). Route it to a disposable Postgres instance so the round
 * trip below is exercised against real SQL, real actions and real loaders.
 */
const harness = vi.hoisted(() => {
  const state: { db: ReturnType<typeof drizzle> | undefined } = { db: undefined };
  const db = new Proxy({}, {
    get(_target, property: string | symbol) {
      const real = state.db as unknown as Record<string | symbol, unknown> | undefined;
      const value = real?.[property];
      return typeof value === 'function' && real ? value.bind(real) : value;
    },
  });
  return { state, db };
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

import { LOCALES } from '@/core/i18n';
import { contentActions } from '@/modules/content/actions';
import { contentLoaders } from '@/modules/content/loaders';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required for integration tests');

const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_legal_deep_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let sql: ReturnType<typeof postgres>;

type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<unknown> };
const adminCtx = { locals: { user: { id: 'admin-1', role: 'admin' } } } as never;

const BRAND_FIRST = 'Auberge des Tests';
const BRAND_SECOND = 'Manoir du Lac';

async function act(action: unknown, input: Record<string, unknown>) {
  return (action as Action).handler(input, adminCtx);
}

async function storedContent(locale: string, fieldKey: string): Promise<string> {
  const [row] = await sql`SELECT content FROM cms_content
    WHERE section_key = 'legal_mentions' AND locale = ${locale} AND field_key = ${fieldKey}`;
  return row?.content as string;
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
  await act(contentActions.saveSiteSetting, {
    settingKey: 'brand_name',
    settingValue: BRAND_FIRST,
    settingType: 'text',
    category: 'brand',
  });
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe('legal CMS deep round-trip on a real database', () => {
  it('resolves {{brand_name}} through legalSections for every locale, follows setting changes and keeps the raw token', async () => {
    expect(LOCALES).toEqual(['fr', 'en', 'ar', 'zh']);

    for (const locale of LOCALES) {
      const raw = `Éditeur : {{brand_name}} (${locale})`;
      await act(contentActions.upsertCmsContent, {
        sectionKey: 'legal_mentions',
        locale,
        fieldKey: 'title',
        content: raw,
      });

      const first = await contentLoaders.legalSections(locale);
      expect(first.sections[0].title).toContain(BRAND_FIRST);
      expect(first.sections[0].title).not.toContain('{{brand_name}}');
      expect(await storedContent(locale, 'title')).toBe(raw);

      // Changing the setting through the real action must invalidate the site
      // cache and be visible on the very next legalSections read.
      await act(contentActions.saveSiteSetting, {
        settingKey: 'brand_name',
        settingValue: `${BRAND_SECOND} ${locale}`,
        settingType: 'text',
        category: 'brand',
      });
      const changed = `${BRAND_SECOND} ${locale}`;
      const second = await contentLoaders.legalSections(locale);
      expect(second.sections[0].title).toContain(changed);
      expect(second.sections[0].title).not.toContain(BRAND_FIRST);
      // The CMS row was never rewritten: interpolation is read-time only.
      expect(await storedContent(locale, 'title')).toBe(raw);

      // Restore a shared value so the next locale starts from a known state.
      await act(contentActions.saveSiteSetting, {
        settingKey: 'brand_name',
        settingValue: BRAND_FIRST,
        settingType: 'text',
        category: 'brand',
      });
    }
  });

  it('resolves tokens inside CMS items as well, and only for the requested locale', async () => {
    await act(contentActions.saveSiteSetting, {
      settingKey: 'brand_name',
      settingValue: BRAND_FIRST,
      settingType: 'text',
      category: 'brand',
    });
    const items = JSON.stringify([
      { question: 'Contact de {{brand_name}}', answer: 'Siège : {{brand_name}} / {{inconnu}}' },
    ]);
    await act(contentActions.bulkUpsertCms, {
      sectionKey: 'legal_cgv',
      locale: 'fr',
      fields: [{ fieldKey: 'items', content: items }],
    });

    const view = await contentLoaders.legalSections('fr');
    expect(view.sections[2].items[0]).toEqual({
      question: `Contact de ${BRAND_FIRST}`,
      answer: `Siège : ${BRAND_FIRST} / `,
    });
    const otherLocale = await contentLoaders.legalSections('en');
    expect(otherLocale.sections[2].items[0].question).not.toContain(BRAND_FIRST);
    // `bulkUpsertCms` writes under legal_cgv: the stored text keeps the token.
    const [row] = await sql`SELECT content FROM cms_content
      WHERE section_key = 'legal_cgv' AND locale = 'fr' AND field_key = 'items'`;
    expect(row?.content).toBe(items);
  });
});
