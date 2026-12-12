import { defineAction } from 'astro:actions';
import { asc } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { adminGuard } from '@/core/action-contract';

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
};
