import { ActionError, defineAction } from 'astro:actions';
import { asc, eq } from 'drizzle-orm';
import { z } from 'astro/zod';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { adminGuard } from '@/core/action-contract';
import { freshness } from '@/core/freshness';
import { t } from '@/core/i18n';
import { CORE_THEME_FIELDS } from '@/modules/settings/loaders';

const settingKeyInput = z.object({ settingKey: z.string().min(1) });

/** Message explicite renvoyé à l'administrateur lors d'une suppression interdite. */
export function coreThemeFieldProtectionMessage(settingKey: string): string {
  return `${t('theme.coreFieldProtected', 'fr')} (${settingKey})`;
}

export const settingsActions = {
  listSiteSettings: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      return db.select().from(schema.siteSettings).orderBy(asc(schema.siteSettings.category));
    },
  }),

  listThemeSettings: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      return db.select().from(schema.themeSettings).orderBy(asc(schema.themeSettings.category));
    },
  }),

  deleteSiteSetting: defineAction({
    input: settingKeyInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.siteSettings)
        .where(eq(schema.siteSettings.settingKey, input.settingKey));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  deleteThemeSetting: defineAction({
    input: settingKeyInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      if (CORE_THEME_FIELDS.some((field) => field.key === input.settingKey)) {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: coreThemeFieldProtectionMessage(input.settingKey),
        });
      }
      await db.delete(schema.themeSettings)
        .where(eq(schema.themeSettings.settingKey, input.settingKey));
      freshness.declareChange('theme');
      return { success: true };
    },
  }),
};
