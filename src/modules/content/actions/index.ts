import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard, localeField, uuidField } from '@/core/action-contract';
import { freshness } from '@/core/freshness';
import {
  cmsContent,
  pageSections,
  siteSettings,
  themeSettings,
} from '@/modules/content/schema';

export const contentActions = {
  listCmsContent: defineAction({
    input: z.object({ sectionKey: z.string().optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const conditions = input.sectionKey ? eq(cmsContent.sectionKey, input.sectionKey) : undefined;
      return db.select().from(cmsContent).where(conditions)
        .orderBy(asc(cmsContent.sectionKey), asc(cmsContent.locale));
    },
  }),

  upsertCmsContent: defineAction({
    input: z.object({
      sectionKey: z.string().min(1),
      locale: localeField,
      fieldKey: z.string().min(1),
      content: z.string(),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [row] = await db.insert(cmsContent).values(input).onConflictDoUpdate({
        target: [cmsContent.sectionKey, cmsContent.locale, cmsContent.fieldKey],
        set: { content: input.content, updatedAt: new Date() },
      }).returning({ id: cmsContent.id });
      freshness.declareChange('cms');
      return row.id;
    },
  }),

  deleteCmsContent: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(cmsContent).where(eq(cmsContent.id, input.id));
      freshness.declareChange('cms');
      return { success: true };
    },
  }),

  bulkUpsertCms: defineAction({
    input: z.object({
      sectionKey: z.string().min(1),
      locale: localeField,
      fields: z.array(z.object({ fieldKey: z.string().min(1), content: z.string() })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await Promise.all(input.fields.map((field) =>
        db.insert(cmsContent).values({
          sectionKey: input.sectionKey,
          locale: input.locale,
          fieldKey: field.fieldKey,
          content: field.content,
        }).onConflictDoUpdate({
          target: [cmsContent.sectionKey, cmsContent.locale, cmsContent.fieldKey],
          set: { content: field.content, updatedAt: new Date() },
        }),
      ));
      freshness.declareChange('cms');
      return { success: true };
    },
  }),

  saveSiteSetting: defineAction({
    input: z.object({
      settingKey: z.string().min(1),
      settingValue: z.string(),
      settingType: z.string().default('text'),
      category: z.string().default('general'),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [row] = await db.insert(siteSettings).values(input).onConflictDoUpdate({
        target: siteSettings.settingKey,
        set: {
          settingValue: input.settingValue,
          settingType: input.settingType,
          category: input.category,
          updatedAt: new Date(),
        },
      }).returning({ id: siteSettings.id });
      freshness.declareChange('site');
      return { id: row.id };
    },
  }),

  saveThemeSetting: defineAction({
    input: z.object({
      settingKey: z.string().min(1),
      settingValue: z.string(),
      settingType: z.string().default('color'),
      category: z.string().default('general'),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [row] = await db.insert(themeSettings).values(input).onConflictDoUpdate({
        target: themeSettings.settingKey,
        set: {
          settingValue: input.settingValue,
          settingType: input.settingType,
          category: input.category,
          updatedAt: new Date(),
        },
      }).returning({ id: themeSettings.id });
      freshness.declareChange('theme');
      return { id: row.id };
    },
  }),

  listPageSections: defineAction({
    input: z.object({ pageSlug: z.string().default('accueil') }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return db.select().from(pageSections)
        .where(eq(pageSections.pageSlug, input.pageSlug))
        .orderBy(asc(pageSections.sortOrder));
    },
  }),

  savePageSections: defineAction({
    input: z.object({
      pageSlug: z.string().default('accueil'),
      sections: z.array(z.object({
        sectionKey: z.string().min(1).max(50),
        sortOrder: z.number().int().min(0),
        isVisible: z.boolean(),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const currentKeys = input.sections.map((section) => section.sectionKey);
      const existing = await db.select({ sectionKey: pageSections.sectionKey })
        .from(pageSections)
        .where(eq(pageSections.pageSlug, input.pageSlug));
      for (const row of existing) {
        if (!currentKeys.includes(row.sectionKey)) {
          await db.delete(pageSections).where(and(
            eq(pageSections.pageSlug, input.pageSlug),
            eq(pageSections.sectionKey, row.sectionKey),
          ));
        }
      }
      for (const section of input.sections) {
        await db.insert(pageSections).values({
          pageSlug: input.pageSlug,
          sectionKey: section.sectionKey,
          sortOrder: section.sortOrder,
          isVisible: section.isVisible,
          updatedAt: new Date(),
        }).onConflictDoUpdate({
          target: [pageSections.pageSlug, pageSections.sectionKey],
          set: {
            sortOrder: section.sortOrder,
            isVisible: section.isVisible,
            updatedAt: new Date(),
          },
        });
      }
      freshness.declareChange('sections');
      return { success: true };
    },
  }),
};
