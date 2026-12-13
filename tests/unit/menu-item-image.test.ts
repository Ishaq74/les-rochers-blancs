import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '@/db/schema';

type Row = Record<string, any>;

const MENU_ID = '10000000-1000-4000-8000-000000000001';
const CATEGORY_ID = '20000000-2000-4000-8000-000000000002';
const ITEM_ID = '30000000-3000-4000-8000-000000000003';
const IMAGE_URL = '/uploads/tarte-tomates.jpg';

const state = {
  menus: [] as Row[],
  menuTranslations: [] as Row[],
  categories: [] as Row[],
  categoryTranslations: [] as Row[],
  items: [] as Row[],
  itemTranslations: [] as Row[],
};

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
import { buildAdminTableModel } from '@/core/admin-table';
import { restaurantActions } from '@/modules/restaurant/actions';
import { menuItemTable } from '@/modules/restaurant/admin/columns';
import { createRestaurantLoaders } from '@/modules/restaurant/loaders';

function makeFakeDb() {
  const tables = new Map<unknown, Row[]>([
    [schema.restaurantMenus, state.menus],
    [schema.restaurantMenuTranslations, state.menuTranslations],
    [schema.menuCategories, state.categories],
    [schema.menuCategoryTranslations, state.categoryTranslations],
    [schema.menuItems, state.items],
    [schema.menuItemTranslations, state.itemTranslations],
  ]);
  const rowsFor = (table: unknown) => tables.get(table) ?? [];

  const selectChain = () => {
    let current: Row[] = [];
    const chain: any = {
      from(table: unknown) {
        current = rowsFor(table);
        return chain;
      },
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      offset: () => chain,
      then: (resolve: any, reject: any) => Promise.resolve(current).then(resolve, reject),
    };
    return chain;
  };

  const fake: any = {
    select: () => selectChain(),
    insert(table: unknown) {
      return {
        values(values: Row | Row[]) {
          const rows = Array.isArray(values) ? values : [values];
          if (table === schema.menuItems && !rows[0]?.id) rows[0].id = ITEM_ID;
          rowsFor(table).push(...rows);
          return {
            returning: () => Promise.resolve([{ id: rows[0]?.id }]),
            then: (resolve: any, reject: any) => Promise.resolve(rows).then(resolve, reject),
          };
        },
      };
    },
    update(table: unknown) {
      return {
        set(values: Row) {
          return {
            where: () => {
              for (const row of rowsFor(table)) Object.assign(row, values);
              return Promise.resolve();
            },
          };
        },
      };
    },
    delete(table: unknown) {
      return {
        where: () => {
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

function saveItem(input: Record<string, unknown> = {}) {
  return (restaurantActions.saveMenuItem.handler as any)({
    categoryId: CATEGORY_ID,
    slug: 'tarte-tomates',
    price: '12.50',
    isActive: true,
    sortOrder: 0,
    translations: [{ locale: 'fr', name: 'Tarte aux tomates', description: '' }],
    ...input,
  }, ctx);
}

async function adminRow() {
  const loaders = createRestaurantLoaders(db as never);
  const result = await loaders.listAdminMenus();
  const model = buildAdminTableModel({
    descriptor: menuItemTable,
    result: { ...result, items: result.menuItems },
    lang: 'fr',
    basePath: '/admin/menus',
  });
  return {
    imageUrl: result.menuItems[0]?.imageUrl,
    imageCell: model.rows[0]?.image,
    hasImageColumn: model.columns.some((column) => column.key === 'image'),
    publicImageUrl: (await loaders.listPublicMenus('fr')).items[0]?.image_url,
  };
}

describe('Image d’un plat du restaurant (action ↔ descripteur admin)', () => {
  beforeEach(() => {
    for (const rows of Object.values(state)) rows.length = 0;
    state.menus.push({
      id: MENU_ID, slug: 'ete', price: '28.00', year: 2026,
      isActive: true, sortOrder: 0,
    });
    state.menuTranslations.push({ menuId: MENU_ID, locale: 'fr', name: 'Menu été' });
    state.categories.push({ id: CATEGORY_ID, menuId: MENU_ID, slug: 'entrees', isActive: true, sortOrder: 0 });
    state.categoryTranslations.push({ categoryId: CATEGORY_ID, locale: 'fr', name: 'Entrées' });
    Object.assign(db as any, makeFakeDb());
  });

  it('conserve l’URL fournie pour l’édition, la vignette et le menu public', async () => {
    await saveItem({ imageUrl: IMAGE_URL });

    const row = await adminRow();
    expect(row.hasImageColumn).toBe(true);
    expect(row.imageUrl).toBe(IMAGE_URL);
    expect(row.imageCell).toBe(IMAGE_URL);
    expect(row.publicImageUrl).toBe(IMAGE_URL);
  });

  it('efface l’image quand une valeur vide est sauvegardée', async () => {
    await saveItem({ imageUrl: IMAGE_URL });
    await saveItem({ id: ITEM_ID, imageUrl: '' });

    const row = await adminRow();
    expect(row.imageUrl).toBe('');
    expect(row.imageCell).toBe('—');
    expect(row.publicImageUrl).toBe('');
  });
});
