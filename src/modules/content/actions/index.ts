import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { pages } from '@/db/schema';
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

  // -------------------------------------------------
  // PAGES (CMS page management)
  // -------------------------------------------------
  listPages: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      return db.select().from(pages).orderBy(asc(pages.sortOrder));
    },
  }),

  /**
   * Création, mise à jour de titre et renommage d'une page CMS.
   *
   * `currentSlug` est fourni par l'éditeur d'une page existante. Quand il
   * diffère du nouveau `slug`, on choisit la voie sûre du « réinsérer puis
   * supprimer » dans une transaction : la nouvelle page est insérée, ses
   * sections sont déplacées de l'ancien slug vers le nouveau, puis l'ancienne
   * page est supprimée. Un `savePage` naive avec le nouveau slug créerait une
   * page orpheline et laisserait les sections sous l'ancien slug (elles sont
   * clés par `pageSlug`). Les pages système et les collisions de slug sont
   * refusées. Le contenu markdown n'est pas déplacé : `cmsContent` est global
   * et clé par (sectionKey, locale, fieldKey), sans référence à une page.
   */
  savePage: defineAction({
    input: z.object({
      slug: z.string().min(1).max(100).regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u),
      title: z.string().min(1).max(200),
      isSystem: z.boolean().default(false),
      sortOrder: z.number().int().min(0).default(0),
      currentSlug: z.string().min(1).optional(),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const currentSlug = input.currentSlug;
      if (currentSlug && currentSlug !== input.slug) {
        const result = await db.transaction(async (tx) => {
          const [current] = await tx.select().from(pages).where(eq(pages.slug, currentSlug));
          if (!current) throw new ActionError({ code: 'NOT_FOUND', message: 'Page not found' });
          if (current.isSystem) {
            throw new ActionError({ code: 'BAD_REQUEST', message: 'Cannot rename system page' });
          }
          const [collision] = await tx.select({ slug: pages.slug })
            .from(pages)
            .where(eq(pages.slug, input.slug));
          if (collision) {
            throw new ActionError({ code: 'CONFLICT', message: 'Slug already exists' });
          }

          await tx.insert(pages).values({
            slug: input.slug,
            title: input.title,
            isSystem: false,
            sortOrder: current.sortOrder,
            updatedAt: new Date(),
          });
          // Des sections orphelines pourraient déjà porter le nouveau slug :
          // on les remplace par celles de la page renommée, sans duplication.
          await tx.delete(pageSections).where(eq(pageSections.pageSlug, input.slug));
          await tx.update(pageSections)
            .set({ pageSlug: input.slug, updatedAt: new Date() })
            .where(eq(pageSections.pageSlug, currentSlug));
          await tx.delete(pages).where(eq(pages.slug, currentSlug));
          return { slug: input.slug, renamed: true as const };
        });
        freshness.declareChange('sections');
        return result;
      }

      const [row] = await db.insert(pages).values({
        slug: input.slug,
        title: input.title,
        isSystem: input.isSystem,
        sortOrder: input.sortOrder,
        updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: pages.slug,
        set: {
          title: input.title,
          sortOrder: input.sortOrder,
          updatedAt: new Date(),
        },
      }).returning();
      return row;
    },
  }),

  deletePage: defineAction({
    input: z.object({ slug: z.string().min(1) }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      // Prevent deleting system pages
      const [page] = await db.select().from(pages).where(eq(pages.slug, input.slug));
      if (page?.isSystem) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Cannot delete system page' });
      }
      // Delete associated sections
      await db.delete(pageSections).where(eq(pageSections.pageSlug, input.slug));
      await db.delete(pages).where(eq(pages.slug, input.slug));
      return { success: true };
    },
  }),
};
