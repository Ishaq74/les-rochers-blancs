import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '@/db/schema';

type Row = Record<string, any>;

const state = {
  posts: [] as Row[],
  translations: [] as Row[],
  categories: [] as Row[],
  links: [] as Row[],
};

const CAT_A = '11111111-1111-4111-8111-111111111111';
const CAT_B = '22222222-2222-4222-8222-222222222222';
const UNKNOWN_CAT = '99999999-9999-4999-8999-999999999999';
const POST_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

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

// La base est un objet mutable : on remplace ses méthodes avant chaque cas,
// exactement comme le font les tests de loaders avec leur base factice.
vi.mock('@/db', () => ({ db: {} }));

import { db } from '@/db';
import { blogActions } from '@/modules/blog/actions';
import { createBlogLoaders } from '@/modules/blog/loaders';

function makeFakeDb() {
  const tableRows = new Map<unknown, Row[]>([
    [schema.blogPosts, state.posts],
    [schema.blogPostTranslations, state.translations],
    [schema.blogCategories, state.categories],
    [schema.blogPostCategories, state.links],
  ]);
  const rowsFor = (table: unknown) => tableRows.get(table) ?? [];

  const selectChain = (fields?: Record<string, unknown>) => {
    let current: Row[] = [];
    const chain: any = {
      from(table: unknown) {
        current = fields && 'value' in fields
          ? [{ value: rowsFor(table).length }]
          : rowsFor(table);
        return chain;
      },
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      offset: () => chain,
      innerJoin: () => chain,
      leftJoin: () => chain,
      then: (resolve: any, reject: any) => Promise.resolve(current).then(resolve, reject),
    };
    return chain;
  };

  const fake: any = {
    select: (fields?: Record<string, unknown>) => selectChain(fields),
    insert(table: unknown) {
      return {
        values(values: Row | Row[]) {
          const rows = Array.isArray(values) ? values : [values];
          rowsFor(table).push(...rows);
          const first = rows[0] ?? {};
          if (table === schema.blogPosts && !first.id) first.id = POST_ID;
          return {
            returning: () => Promise.resolve([{ id: first.id }]),
            then: (resolve: any, reject: any) => Promise.resolve(rows).then(resolve, reject),
          };
        },
      };
    },
    update: () => ({ set: () => ({ where: () => Promise.resolve() }) }),
    delete(table: unknown) {
      return {
        where() {
          rowsFor(table).splice(0);
          return Promise.resolve();
        },
      };
    },
    transaction: (run: (tx: unknown) => Promise<unknown>) => run(fake),
  };
  return fake;
}

const ctx = { locals: { user: { id: 'u-admin', role: 'admin' } } } as never;

function save(input: Record<string, unknown>) {
  return (blogActions.saveBlogPost.handler as any)({
    slug: 'voyage',
    isPublished: true,
    categoryIds: [],
    translations: [{ locale: 'fr', title: 'Voyage' }],
    ...input,
  }, ctx);
}

describe('Enregistrement des catégories d’un article (action ↔ loader)', () => {
  beforeEach(() => {
    state.posts.length = 0;
    state.translations.length = 0;
    state.links.length = 0;
    state.categories.length = 0;
    state.categories.push(
      { id: CAT_A, slug: 'mer', isActive: true, sortOrder: 0 },
      { id: CAT_B, slug: 'montagne', isActive: true, sortOrder: 1 },
    );
    Object.assign(db as any, makeFakeDb());
  });

  it('conserve les catégories cochées, les relit pour l’éditeur et remplace le jeu de liens', async () => {
    await save({ categoryIds: [CAT_A, CAT_B] });

    expect(state.links).toEqual([
      { postId: POST_ID, categoryId: CAT_A },
      { postId: POST_ID, categoryId: CAT_B },
    ]);
    const loaders = createBlogLoaders(db as never);
    expect((await loaders.listAdminPosts()).items[0].categoryIds).toEqual([CAT_A, CAT_B]);

    // Une seconde sauvegarde remplace l'ancien jeu : aucun lien en plus.
    await save({ id: POST_ID, categoryIds: [CAT_B] });
    expect(state.links).toEqual([{ postId: POST_ID, categoryId: CAT_B }]);
    expect((await loaders.listAdminPosts()).items[0].categoryIds).toEqual([CAT_B]);
  });

  it('efface tous les liens quand aucune catégorie n’est cochée', async () => {
    state.posts.push({ id: POST_ID, slug: 'voyage', isPublished: true });
    state.links.push(
      { postId: POST_ID, categoryId: CAT_A },
      { postId: POST_ID, categoryId: CAT_B },
    );

    await save({ id: POST_ID, categoryIds: [] });

    expect(state.links).toEqual([]);
    const loaders = createBlogLoaders(db as never);
    expect((await loaders.listAdminPosts()).items[0].categoryIds).toEqual([]);
  });

  it('rejette un identifiant de catégorie inconnu avant toute écriture', async () => {
    await expect(save({ categoryIds: [CAT_A, UNKNOWN_CAT] })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
    await expect(save({ categoryIds: [UNKNOWN_CAT] })).rejects.toThrow(UNKNOWN_CAT);
    expect(state.links).toEqual([]);
  });
});
