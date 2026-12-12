import { defineAction } from 'astro:actions';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard } from '@/core/action-contract';
import { freshness } from '@/core/freshness';
import { siteSettings } from '@/modules/booking/schema';
import { saveBookingConfigInput } from '@/modules/booking/validation';

async function upsertSetting(key: string, value: string, type: string, category: string) {
  await db.insert(siteSettings).values({ settingKey: key, settingValue: value, settingType: type, category })
    .onConflictDoUpdate({
      target: siteSettings.settingKey,
      set: { settingValue: value, settingType: type, category, updatedAt: new Date() },
    });
}

export const bookingActions = {
  saveBookingConfig: defineAction({
    input: saveBookingConfigInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await upsertSetting('booking_url', input.defaultUrl, 'url', 'booking');
      await upsertSetting('booking_sections', input.sections.join(','), 'text', 'booking');
      for (const [locale, url] of Object.entries(input.urls)) {
        if (!/^\w{2,5}$/.test(locale)) continue;
        await upsertSetting(`booking_url_${locale}`, url, 'url', 'booking');
      }
      freshness.declareChange('site');
      return { success: true };
    },
  }),
};
