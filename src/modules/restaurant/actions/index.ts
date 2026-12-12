import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { adminGuard, localeField, uuidField } from '@/core/action-contract';
import { translatedUpsert } from '@/core/translated-upsert';

export const restaurantActions = {
  // -------------------------------------------------
  // RESTAURANT PRICING ITEMS
  // -------------------------------------------------
  listRestaurantPricingItems: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await db.select().from(schema.restaurantPricingItems).orderBy(asc(schema.restaurantPricingItems.sortOrder));
      const translations = await db.select().from(schema.restaurantPricingTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.itemId === r.id),
      }));
    },
  }),

  saveRestaurantPricingItem: defineAction({
    input: z.object({
      id: uuidField.optional(),
      slug: z.string().min(1),
      price: z.string().nullable().optional(),
      isActive: z.boolean().default(true),
      sortOrder: z.number().int().default(0),
      translations: z.array(z.object({
        locale: localeField,
        name: z.string().min(1),
        description: z.string().optional(),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { id, translations, ...data } = input;
      return translatedUpsert({
        id,
        table: schema.restaurantPricingItems,
        translationsTable: schema.restaurantPricingTranslations,
        foreignKey: 'itemId',
        data,
        translations,
      });
    },
  }),

  deleteRestaurantPricingItem: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.restaurantPricingItems).where(eq(schema.restaurantPricingItems.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // RESTAURANT MENUS
  // -------------------------------------------------
  listMenus: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await db.select().from(schema.restaurantMenus).orderBy(asc(schema.restaurantMenus.sortOrder));
      const translations = await db.select().from(schema.restaurantMenuTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.menuId === r.id),
      }));
    },
  }),

  saveMenu: defineAction({
    input: z.object({
      id: uuidField.optional(),
      slug: z.string().min(1),
      price: z.string().nullable().optional(),
      year: z.number().int().nullable().optional(),
      startDate: z.string().nullable().optional(),
      endDate: z.string().nullable().optional(),
      imageUrl: z.string().optional(),
      isActive: z.boolean().default(true),
      sortOrder: z.number().int().default(0),
      translations: z.array(z.object({
        locale: localeField,
        name: z.string().min(1),
        description: z.string().optional(),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;
      return translatedUpsert({
        id,
        table: schema.restaurantMenus,
        translationsTable: schema.restaurantMenuTranslations,
        foreignKey: 'menuId',
        data,
        translations,
      });
    },
  }),

  deleteMenu: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.restaurantMenus).where(eq(schema.restaurantMenus.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // MENU CATEGORIES
  // -------------------------------------------------
  listMenuCategories: defineAction({
    input: z.object({ menuId: uuidField.optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const conditions = input.menuId ? eq(schema.menuCategories.menuId, input.menuId) : undefined;
      const rows = await db.select().from(schema.menuCategories).where(conditions).orderBy(asc(schema.menuCategories.sortOrder));
      const translations = await db.select().from(schema.menuCategoryTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.categoryId === r.id),
      }));
    },
  }),

  saveMenuCategory: defineAction({
    input: z.object({
      id: uuidField.optional(),
      menuId: uuidField.nullable().optional(),
      slug: z.string().min(1),
      sortOrder: z.number().int().default(0),
      isActive: z.boolean().default(true),
      translations: z.array(z.object({
        locale: localeField,
        name: z.string().min(1),
        description: z.string().optional(),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;
      return translatedUpsert({
        id,
        table: schema.menuCategories,
        translationsTable: schema.menuCategoryTranslations,
        foreignKey: 'categoryId',
        data,
        translations,
      });
    },
  }),

  deleteMenuCategory: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.menuCategories).where(eq(schema.menuCategories.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // MENU ITEMS
  // -------------------------------------------------
  listMenuItems: defineAction({
    input: z.object({ categoryId: uuidField.optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const conditions = input.categoryId ? eq(schema.menuItems.categoryId, input.categoryId) : undefined;
      const rows = await db.select().from(schema.menuItems).where(conditions).orderBy(asc(schema.menuItems.sortOrder));
      const translations = await db.select().from(schema.menuItemTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.itemId === r.id),
      }));
    },
  }),

  saveMenuItem: defineAction({
    input: z.object({
      id: uuidField.optional(),
      categoryId: uuidField,
      slug: z.string().min(1),
      price: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid price (e.g. 12 or 12.50)'),
      imageUrl: z.string().optional(),
      isVegetarian: z.boolean().default(false),
      isVegan: z.boolean().default(false),
      isGlutenFree: z.boolean().default(false),
      isSignature: z.boolean().default(false),
      isActive: z.boolean().default(true),
      sortOrder: z.number().int().default(0),
      translations: z.array(z.object({
        locale: localeField,
        name: z.string().min(1),
        description: z.string().optional(),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;
      return translatedUpsert({
        id,
        table: schema.menuItems,
        translationsTable: schema.menuItemTranslations,
        foreignKey: 'itemId',
        data,
        translations,
      });
    },
  }),

  deleteMenuItem: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.menuItems).where(eq(schema.menuItems.id, input.id));
      return { success: true };
    },
  }),
};
