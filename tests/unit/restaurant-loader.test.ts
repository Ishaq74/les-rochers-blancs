import { describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({ db: {} }));

import * as schema from '@/db/schema';
import { createRestaurantLoaders } from '@/modules/restaurant/loaders';

const menus = [
  { id: 'm1', slug: 'menu-noel', price: '48.00', year: 2026, isActive: true, sortOrder: 1 },
  { id: 'm2', slug: 'menu-paques', price: null, year: 2026, isActive: false, sortOrder: 2 },
];
const menuTranslations = [
  { menuId: 'm1', locale: 'fr', name: 'Menu Noël' },
  { menuId: 'm2', locale: 'fr', name: 'Menu Pâques' },
];
const categories = [
  { id: 'c1', menuId: 'm1', slug: 'entrees', isActive: true, sortOrder: 1 },
  { id: 'c2', menuId: 'm2', slug: 'desserts', isActive: true, sortOrder: 2 },
];
const categoryTranslations = [
  { categoryId: 'c1', locale: 'fr', name: 'Entrées' },
  { categoryId: 'c2', locale: 'fr', name: 'Desserts' },
];
const items = [
  { id: 'i1', categoryId: 'c1', slug: 'soupe', price: '12.00', isActive: true, sortOrder: 1 },
  { id: 'i2', categoryId: 'c2', slug: 'tarte', price: '8.00', isActive: true, sortOrder: 2 },
];
const itemTranslations = [
  { itemId: 'i1', locale: 'fr', name: 'Soupe' },
  { itemId: 'i2', locale: 'fr', name: 'Tarte' },
];
const pricingItems = [
  { id: 'pr1', slug: 'plat-du-jour', price: '18.00', isActive: true, sortOrder: 1 },
  { id: 'pr2', slug: 'menu-enfant', price: '13.00', isActive: false, sortOrder: 2 },
];
const pricingTranslations = [
  { itemId: 'pr1', locale: 'fr', name: 'Plat du jour' },
  { itemId: 'pr2', locale: 'fr', name: 'Menu enfant' },
];

function fakeDatabase() {
  const rows = new Map<object, unknown[]>([
    [schema.restaurantMenus, menus],
    [schema.restaurantMenuTranslations, menuTranslations],
    [schema.menuCategories, categories],
    [schema.menuCategoryTranslations, categoryTranslations],
    [schema.menuItems, items],
    [schema.menuItemTranslations, itemTranslations],
    [schema.restaurantPricingItems, pricingItems],
    [schema.restaurantPricingTranslations, pricingTranslations],
  ]);
  return {
    select: () => ({
      from: (table: object) => ({
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          Promise.resolve(rows.get(table) ?? []).then(resolve, reject),
      }),
    }),
  };
}

describe('Restaurant admin loaders', () => {
  it('searches menus, paginates and keeps only the categories and items of the page', async () => {
    const loaders = createRestaurantLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminMenus({ search: 'noël', page: 1, limit: 1 });

    expect(result.items.map((item) => item.id)).toEqual(['m1']);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.totalPages).toBe(1);
    expect(result.categories.map((item) => item.id)).toEqual(['c1']);
    expect(result.menuItems.map((item) => item.id)).toEqual(['i1']);
    expect(result.menuItems[0].translations).toEqual([itemTranslations[0]]);
  });

  it('filters and orders pricing items by translated name', async () => {
    const loaders = createRestaurantLoaders(fakeDatabase() as never);
    const result = await loaders.listAdminPricingItems({ search: 'menu', sort: 'name:asc' });

    expect(result.items.map((item) => item.id)).toEqual(['pr2']);
    expect(result.total).toBe(1);
  });
});
