import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '@/db/schema';

type Row = Record<string, any>;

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
import { contentActions } from '@/modules/content/actions';

/** eq(col, value) expose la valeur dans queryChunks ; les autres chunks sont SQL. */
function slugOf(condition: any): string | undefined {
  const found: string[] = [];
  const visit = (node: unknown): void => {
    if (typeof node === 'string') {
      if (node.trim() && !/^[=()\s,]+$/.test(node)) found.push(node);
      return;
    }
    if (!node || typeof node !== 'object') return;
    const value = node as Record<string, unknown>;
    if (Array.isArray(node)) node.forEach(visit);
    else if (Array.isArray(value.queryChunks)) (value.queryChunks as unknown[]).forEach(visit);
    else if (Array.isArray(value.value)) (value.value as unknown[]).forEach(visit);
    else if (typeof value.value === 'string' && value.value.trim()) found.push(value.value);
  };
  visit(condition);
  return found[0];
}

const state = { pages: [] as Row[], sections: [] as Row[] };

function makeFakeDb() {
  const rowsFor = (table: unknown) =>
    table === schema.pages ? state.pages : state.sections;

  const fake: any = {
    select() {
      let table: unknown;
      let slug: string | undefined;
      const chain: any = {
        from(value: unknown) { table = value; return chain; },
        where(condition: unknown) { slug = slugOf(condition); return chain; },
        orderBy: () => chain,
        then(resolve: any, reject: any) {
          const rows = rowsFor(table);
          const result = slug ? rows.filter((row) => row.slug === slug || row.pageSlug === slug) : rows;
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return chain;
    },
    insert(table: unknown) {
      return {
        values(values: Row) {
          const rows = rowsFor(table);
          const existing = rows.find((row) => row.slug === values.slug);
          const row = { id: `generated-${rows.length + 1}`, ...values };
          if (!existing) rows.push(row);
          const chain: any = {
            returning: () => Promise.resolve([existing ?? row]),
            onConflictDoUpdate(options: { set: Row }) {
              if (existing) Object.assign(existing, options.set);
              return chain;
            },
            then: (resolve: any, reject: any) => Promise.resolve([row]).then(resolve, reject),
          };
          return chain;
        },
      };
    },
    update(table: unknown) {
      return {
        set(values: Row) {
          return {
            where(condition: unknown) {
              const slug = slugOf(condition);
              for (const row of rowsFor(table)) {
                if (!slug || row.slug === slug || row.pageSlug === slug) Object.assign(row, values);
              }
              return Promise.resolve();
            },
          };
        },
      };
    },
    delete(table: unknown) {
      return {
        where(condition: unknown) {
          const slug = slugOf(condition);
          const rows = rowsFor(table);
          const kept = rows.filter((row) => row.slug !== slug && row.pageSlug !== slug);
          rows.splice(0, rows.length, ...kept);
          return Promise.resolve();
        },
      };
    },
    transaction: (run: (tx: unknown) => Promise<unknown>) => run(fake),
  };
  return fake;
}

const save = (input: Record<string, unknown>) =>
  (contentActions.savePage.handler as any)(input, ctx);
const remove = (slug: string) =>
  (contentActions.deletePage.handler as any)({ slug }, ctx);

const section = (pageSlug: string, sectionKey: string, sortOrder: number): Row => ({
  pageSlug, sectionKey, sortOrder, isVisible: true,
});

describe('CMS page rename safety', () => {
  beforeEach(() => {
    state.pages.length = 0;
    state.sections.length = 0;
    state.pages.push(
      { id: 'p-home', slug: 'accueil', title: 'Accueil', isSystem: true, sortOrder: 0 },
      { id: 'p-about', slug: 'a-propos', title: 'À propos', isSystem: false, sortOrder: 4 },
    );
    state.sections.push(
      section('accueil', 'hero', 0),
      section('a-propos', 'hero', 0),
      section('a-propos', 'contact', 1),
    );
    Object.assign(db as any, makeFakeDb());
  });

  it('met à jour le titre sans déplacer les sections quand le slug est inchangé', async () => {
    await save({ slug: 'a-propos', title: 'Notre histoire', isSystem: false, sortOrder: 2, currentSlug: 'a-propos' });

    expect(state.pages).toHaveLength(2);
    expect(state.pages.find((page) => page.slug === 'a-propos')).toMatchObject({
      title: 'Notre histoire', isSystem: false, sortOrder: 2,
    });
    expect(state.sections.filter((row) => row.pageSlug === 'a-propos')).toHaveLength(2);
  });

  it('déplace les sections puis supprime l’ancienne page lors d’un renommage', async () => {
    const result = await save({
      slug: 'about', title: 'About', isSystem: false, sortOrder: 0, currentSlug: 'a-propos',
    });

    expect(result).toEqual({ slug: 'about', renamed: true });
    expect(state.pages.find((page) => page.slug === 'a-propos')).toBeUndefined();
    expect(state.pages.find((page) => page.slug === 'about')).toMatchObject({
      title: 'About', isSystem: false, sortOrder: 4,
    });
    expect(state.sections.filter((row) => row.pageSlug === 'about').map((row) => row.sectionKey))
      .toEqual(['hero', 'contact']);
    expect(state.sections.some((row) => row.pageSlug === 'a-propos')).toBe(false);
    expect(state.sections.some((row) => row.pageSlug === 'accueil')).toBe(true);
  });

  it('refuse de renommer une page système sans rien écrire', async () => {
    await expect(save({ slug: 'home', title: 'Home', currentSlug: 'accueil' }))
      .rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(state.pages.some((page) => page.slug === 'home')).toBe(false);
    expect(state.pages.find((page) => page.slug === 'accueil')?.title).toBe('Accueil');
    expect(state.sections.find((row) => row.pageSlug === 'accueil')?.sectionKey).toBe('hero');
  });

  it('refuse un slug déjà pris et une page inexistante', async () => {
    state.pages.push({ slug: 'about', title: 'Occupé', isSystem: false, sortOrder: 9 });
    await expect(save({ slug: 'about', title: 'About', currentSlug: 'a-propos' }))
      .rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(save({ slug: 'autre', title: 'Autre', currentSlug: 'inconnu' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(state.pages.find((page) => page.slug === 'about')?.title).toBe('Occupé');
    expect(state.sections.filter((row) => row.pageSlug === 'a-propos')).toHaveLength(2);
  });

  it('garde le garde-fou de suppression des pages système', async () => {
    await expect(remove('accueil')).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(state.pages.find((page) => page.slug === 'accueil')).toBeDefined();

    await expect(remove('a-propos')).resolves.toMatchObject({ success: true });
    expect(state.pages.find((page) => page.slug === 'a-propos')).toBeUndefined();
    expect(state.sections.some((row) => row.pageSlug === 'a-propos')).toBe(false);
  });

  it('branche le dialogue de renommage de la page sur savePage avec currentSlug', () => {
    const editor = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/admin/cms/[slug].astro'),
      'utf8',
    );
    expect(editor).toContain('btn-edit-page');
    expect(editor).toContain('page-edit-dialog');
    expect(editor).toContain("API('savePage'");
    expect(editor).toContain('currentSlug: slug');
    expect(editor).toContain("API('deletePage'");
    expect(editor).toContain('currentPage.isSystem');
  });
});
