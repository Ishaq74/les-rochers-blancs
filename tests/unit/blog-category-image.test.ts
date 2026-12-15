import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '@/db/schema';

type Row = Record<string, any>;

const CATEGORY_ID = '33333333-3333-4333-8333-333333333333';
const ctx = { locals: { user: { id: 'u-admin', role: 'admin' } } } as never;

vi.mock('astro:actions', () => ({
  defineAction: (definition: unknown) => definition,
  ActionError: class ActionError extends Error {
    code: string;
    constructor(options: { code: string; message: string }) {
      super(options.message);
      this.code = options.code;
    }
  },
}));
vi.mock('@/db', () => ({ db: {} }));

import { db } from '@/db';
import { blogActions } from '@/modules/blog/actions';

const state = { categories: [] as Row[], translations: [] as Row[] };

function makeFakeDb() {
  const rowsFor = (table: unknown) =>
    table === schema.blogCategories ? state.categories : state.translations;

  const selectChain = () => {
    const chain: any = {
      from: (table: unknown) => {
        chain.current = rowsFor(table);
        return chain;
      },
      where: () => chain,
      orderBy: () => chain,
      innerJoin: () => chain,
      then: (resolve: any, reject: any) => Promise.resolve(chain.current).then(resolve, reject),
    };
    return chain;
  };

  const fake: any = {
    select: () => selectChain(),
    insert(table: unknown) {
      return {
        values(values: Row | Row[]) {
          const rows = Array.isArray(values) ? values : [values];
          rowsFor(table).push(...rows);
          const first = rows[0] ?? {};
          if (table === schema.blogCategories && !first.id) first.id = CATEGORY_ID;
          return { returning: () => Promise.resolve([{ id: first.id }]) };
        },
      };
    },
    update(table: unknown) {
      return {
        set(values: Row) {
          return {
            where: () => {
              Object.assign(rowsFor(table)[0], values);
              return Promise.resolve();
            },
          };
        },
      };
    },
    delete(table: unknown) {
      return { where: () => { rowsFor(table).splice(0); return Promise.resolve(); } };
    },
    transaction: (run: (tx: unknown) => Promise<unknown>) => run(fake),
  };
  return fake;
}

async function save(input: Record<string, unknown>) {
  return (blogActions.saveBlogCategory.handler as any)({
    isActive: true,
    sortOrder: 0,
    translations: [{ locale: 'fr', name: 'Mer' }],
    ...input,
  }, ctx);
}

async function list() {
  return (blogActions.listBlogCategories.handler as any)({}, ctx);
}

describe('Blog category image round-trip', () => {
  beforeEach(() => {
    state.categories.length = 0;
    state.translations.length = 0;
    Object.assign(db as any, makeFakeDb());
  });

  it('conserve imageUrl à la création, à l’édition et au vidage', async () => {
    await save({ slug: 'mer', imageUrl: '/images/mer.jpg' });
    expect((await list())[0].imageUrl).toBe('/images/mer.jpg');

    await save({ id: CATEGORY_ID, slug: 'mer', imageUrl: '/images/montagne.jpg' });
    expect(state.categories).toHaveLength(1);
    expect((await list())[0].imageUrl).toBe('/images/montagne.jpg');

    await save({ id: CATEGORY_ID, slug: 'mer', imageUrl: '' });
    expect((await list())[0].imageUrl).toBe('');
  });

  it('envoie le champ imageUrl du panneau d’administration dans le payload', () => {
    const panel = fs.readFileSync(
      path.resolve(process.cwd(), 'src/modules/blog/components/admin/BlogCategoryAdminPanel.astro'),
      'utf8',
    );
    expect(panel).toContain('MediaPicker');
    expect(panel).toContain('name="imageUrl"');
    expect(panel).toContain('imageUrl: form.querySelector');
    expect(panel).toContain('category.imageUrl');
  });
});
