import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { adminGuard, dateField, localeField, uuidField } from '@/core/action-contract';
import { freshness } from '@/core/freshness';
import { translatedUpsert } from '@/core/translated-upsert';

export const hotelActions = {
  // -------------------------------------------------
  // ROOMS
  // -------------------------------------------------
  listRooms: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await db.select().from(schema.rooms).orderBy(asc(schema.rooms.sortOrder));
      const translations = await db.select().from(schema.roomTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.roomId === r.id),
      }));
    },
  }),

  saveRoom: defineAction({
    input: z.object({
      id: uuidField.optional(),
      slug: z.string().min(1),
      roomType: z.enum(['single', 'double', 'twin', 'triple', 'quad', 'five', 'suite']),
      capacity: z.number().int().positive(),
      pricePerNight: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid price (e.g. 120 or 120.50)'),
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
        table: schema.rooms,
        translationsTable: schema.roomTranslations,
        foreignKey: 'roomId',
        data,
        translations,
      });
    },
  }),

  deleteRoom: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.rooms).where(eq(schema.rooms.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // ROOM EXTRAS
  // -------------------------------------------------
  listRoomExtras: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await db.select().from(schema.roomExtras).orderBy(asc(schema.roomExtras.sortOrder));
      const translations = await db.select().from(schema.roomExtraTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.extraId === r.id),
      }));
    },
  }),

  saveRoomExtra: defineAction({
    input: z.object({
      id: uuidField.optional(),
      slug: z.string().min(1),
      price: z.string().nullable().optional(),
      isActive: z.boolean().default(true),
      sortOrder: z.number().int().default(0),
      translations: z.array(z.object({
        locale: localeField,
        label: z.string().min(1),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;
      return translatedUpsert({
        id,
        table: schema.roomExtras,
        translationsTable: schema.roomExtraTranslations,
        foreignKey: 'extraId',
        data,
        translations,
      });
    },
  }),

  deleteRoomExtra: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.roomExtras).where(eq(schema.roomExtras.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // OPENINGS
  // -------------------------------------------------
  listOpenings: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const rows = await db.select().from(schema.openings).orderBy(desc(schema.openings.year), asc(schema.openings.sortOrder));
      const translations = await db.select().from(schema.openingTranslations);
      return rows.map(r => ({
        ...r,
        translations: translations.filter(t => t.openingId === r.id),
      }));
    },
  }),

  saveOpening: defineAction({
    input: z.object({
      id: uuidField.optional(),
      season: z.enum(['summer', 'winter']),
      year: z.number().int(),
      restaurantStartDate: dateField,
      restaurantEndDate: dateField,
      hotelStartDate: dateField,
      hotelEndDate: dateField,
      isActive: z.boolean().default(true),
      sortOrder: z.number().int().default(0),
      translations: z.array(z.object({
        locale: localeField,
        title: z.string().min(1),
        restaurantLabel: z.string(),
        restaurantDates: z.string(),
        hotelLabel: z.string(),
        hotelDates: z.string(),
        closedDays: z.string().optional(),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;
      const saved = await translatedUpsert({
        id,
        table: schema.openings,
        translationsTable: schema.openingTranslations,
        foreignKey: 'openingId',
        data,
        translations,
      });
      freshness.declareChange('cms');
      return saved;
    },
  }),

  deleteOpening: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.openings).where(eq(schema.openings.id, input.id));
      freshness.declareChange('cms');
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // PARTNERS
  // -------------------------------------------------
  listPartners: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      return db.select().from(schema.partners).orderBy(asc(schema.partners.sortOrder));
    },
  }),

  savePartner: defineAction({
    input: z.object({
      id: uuidField.optional(),
      slug: z.string().min(1),
      name: z.string().min(1),
      websiteUrl: z.string().optional(),
      logoUrl: z.string().optional(),
      isActive: z.boolean().default(true),
      sortOrder: z.number().int().default(0),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { id, ...data } = input;
      if (id) {
        await db.update(schema.partners).set({ ...data, updatedAt: new Date() }).where(eq(schema.partners.id, id));
        return { id };
      }
      const [row] = await db.insert(schema.partners).values(data).returning({ id: schema.partners.id });
      return { id: row.id };
    },
  }),

  deletePartner: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.partners).where(eq(schema.partners.id, input.id));
      return { success: true };
    },
  }),
};
