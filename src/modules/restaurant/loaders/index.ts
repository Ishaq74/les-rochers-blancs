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

    async listPublicPricingItems(locale: string) {
      const [rows, translations] = await Promise.all([
        database.select().from(schema.restaurantPricingItems),
        database.select().from(schema.restaurantPricingTranslations),
      ]);
      const translationsByItem = new Map(
        translations
          .filter((row) => row.locale === locale)
          .map((row) => [row.itemId, row] as const),
      );
      return [...rows]
        .filter((row) => row.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => {
          const translation = translationsByItem.get(row.id);
          return {
            label: translation?.name ?? row.slug,
            description: translation?.description ?? null,
            price: row.price,
          };
        });
    },

    async listPublicMenus(locale: string) {
      const [menus, menuTranslations, categories, categoryTranslations, items, itemTranslations] =
        await Promise.all([
          database.select().from(schema.restaurantMenus),
          database.select().from(schema.restaurantMenuTranslations),
          database.select().from(schema.menuCategories),
          database.select().from(schema.menuCategoryTranslations),
          database.select().from(schema.menuItems),
          database.select().from(schema.menuItemTranslations),
        ]);

      const menuNames = new Map(
        menuTranslations
          .filter((row) => row.locale === locale)
          .map((row) => [row.menuId, row] as const),
      );
      const categoryNames = new Map(
        categoryTranslations
          .filter((row) => row.locale === locale)
          .map((row) => [row.categoryId, row] as const),
      );
      const itemNames = new Map(
        itemTranslations
          .filter((row) => row.locale === locale)
          .map((row) => [row.itemId, row] as const),
      );
      const bySortOrder = <T extends { sortOrder: number }>(rows: T[]) =>
        [...rows].sort((a, b) => a.sortOrder - b.sortOrder);

      return {
        menus: bySortOrder(menus.filter((menu) => menu.isActive)).map((menu) => {
          const translation = menuNames.get(menu.id);
          return {
            id: menu.id,
            slug: menu.slug,
            price: menu.price ? parseFloat(menu.price) : null,
            year: menu.year,
            start_date: menu.startDate,
            end_date: menu.endDate,
            image_url: menu.imageUrl,
            is_active: menu.isActive,
            sort_order: menu.sortOrder,
            name: translation?.name ?? menu.slug,
            description: translation?.description ?? null,
          };
        }),
        categories: bySortOrder(categories.filter((category) => category.isActive)).map((category) => {
          const translation = categoryNames.get(category.id);
          return {
            id: category.id,
            menu_id: category.menuId,
            slug: category.slug,
            sort_order: category.sortOrder,
            name: translation?.name ?? category.slug,
            description: translation?.description ?? null,
          };
        }),
        items: bySortOrder(items.filter((item) => item.isActive)).map((item) => {
          const translation = itemNames.get(item.id);
          return {
            id: item.id,
            category_id: item.categoryId,
            slug: item.slug,
            price: parseFloat(item.price),
            image_url: item.imageUrl,
            is_vegetarian: item.isVegetarian,
            is_vegan: item.isVegan,
            is_gluten_free: item.isGlutenFree,
            is_signature: item.isSignature,
            sort_order: item.sortOrder,
            name: translation?.name ?? item.slug,
            description: translation?.description ?? null,
          };
        }),
      };
    },
  };
}

export const restaurantLoaders = createRestaurantLoaders();
