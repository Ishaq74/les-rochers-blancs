import { db as defaultDb } from '@/db';
import * as schema from '@/db/schema';
import { pickTranslation } from '@/core/localized-read';

type Database = typeof defaultDb;

export interface AdminListOptions {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  locale?: string;
}

interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

function paginateItems<T>(items: T[], options: AdminListOptions): PageResult<T> {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, options.limit ?? 20);
  const total = items.length;
  return {
    items: items.slice((page - 1) * limit, page * limit),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

function searchTerms(options: AdminListOptions): string[] {
  return options.search?.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? [];
}

function matches(values: Array<string | number | null | undefined>, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const haystack = values.map((value) => String(value ?? '').toLowerCase());
  return terms.every((term) => haystack.some((value) => value.includes(term)));
}

export function createRestaurantLoaders(database: Database = defaultDb) {
  return {
    async listAdminMenus(options: AdminListOptions = {}) {
      const [menus, menuTranslations, categories, categoryTranslations, items, itemTranslations] =
        await Promise.all([
          database.select().from(schema.restaurantMenus),
          database.select().from(schema.restaurantMenuTranslations),
          database.select().from(schema.menuCategories),
          database.select().from(schema.menuCategoryTranslations),
          database.select().from(schema.menuItems),
          database.select().from(schema.menuItemTranslations),
        ]);
      const locale = options.locale ?? 'fr';
      const nameOf = (translations: Array<{ locale: string; name: string }>) =>
        pickTranslation(translations, locale)?.name ?? '';
      const menusWithTranslations = menus.map((menu) => ({
        ...menu,
        translations: menuTranslations.filter((item) => item.menuId === menu.id),
      }));
      const filtered = menusWithTranslations.filter((menu) => matches([
        nameOf(menu.translations), menu.slug, menu.year,
      ], searchTerms(options)));
      const sorted = [...filtered].sort((a, b) => {
        switch (options.sort) {
          case 'name:desc': return nameOf(b.translations).localeCompare(nameOf(a.translations));
          case 'name:asc': return nameOf(a.translations).localeCompare(nameOf(b.translations));
          default: return a.sortOrder - b.sortOrder || nameOf(a.translations).localeCompare(nameOf(b.translations));
        }
      });
      const page = paginateItems(sorted, options);
      const menuIds = new Set(page.items.map((menu) => menu.id));
      const pageCategories = categories
        .filter((category) => !category.menuId || menuIds.has(category.menuId))
        .map((category) => ({
          ...category,
          translations: categoryTranslations.filter((item) => item.categoryId === category.id),
        }));
      const categoryIds = new Set(pageCategories.map((category) => category.id));
      return {
        ...page,
        categories: pageCategories,
        menuItems: items
          .filter((item) => item.categoryId && categoryIds.has(item.categoryId))
          .map((item) => ({
            ...item,
            translations: itemTranslations.filter((translation) => translation.itemId === item.id),
          })),
      };
    },

    async listAdminPricingItems(options: AdminListOptions = {}) {
      const [rows, translations] = await Promise.all([
        database.select().from(schema.restaurantPricingItems),
        database.select().from(schema.restaurantPricingTranslations),
      ]);
      const locale = options.locale ?? 'fr';
      const items = rows.map((row) => ({
        ...row,
        translations: translations.filter((item) => item.itemId === row.id),
      }));
      const nameOf = (row: (typeof items)[number]) =>
        pickTranslation(row.translations, locale)?.name ?? '';
      const filtered = items.filter((row) => matches([
        nameOf(row), row.slug, row.price,
      ], searchTerms(options)));
      const sorted = [...filtered].sort((a, b) => {
        switch (options.sort) {
          case 'name:desc': return nameOf(b).localeCompare(nameOf(a));
          case 'name:asc': return nameOf(a).localeCompare(nameOf(b));
          default: return a.sortOrder - b.sortOrder || nameOf(a).localeCompare(nameOf(b));
        }
      });
      return paginateItems(sorted, options);
    },
  };
}

export const restaurantLoaders = createRestaurantLoaders();
