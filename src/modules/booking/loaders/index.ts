import { z } from 'zod';
import { db } from '@/db';
import { freshness } from '@/core/freshness';
import { t, type Locale } from '@/core/i18n';
import {
  DEFAULT_BOOKING_URL,
  parseBookingSections,
  resolveBookingUrl,
} from '@/modules/booking/domain';
import { siteSettings } from '@/modules/booking/schema';

const urlSchema = z.string().trim().url().refine(
  (value) => value.startsWith('https://') || value.startsWith('http://'),
  'Booking URL must be absolute',
);

export interface BookingConfig {
  url: string;
  label: string;
  sections: string[];
  urls: Record<string, string>;
}

export function createBookingLoaders(database = db) {
  return {
    async getBooking(locale: Locale): Promise<BookingConfig> {
      const raw = await freshness.read('site', 'booking', async () => {
        const rows = await database.select().from(siteSettings);
        const values = new Map(rows.map((row) => [row.settingKey, row.settingValue]));

        const urls: Record<string, string> = {};
        for (const [key, value] of values) {
          const match = /^booking_url(?:_(\w+))?$/.exec(key);
          if (!match) continue;
          const parsed = urlSchema.safeParse(value);
          if (parsed.success) urls[match[1] ?? 'fr'] = parsed.data;
        }

        return { urls, sections: parseBookingSections(values.get('booking_sections')) };
      });

      return {
        url: resolveBookingUrl(raw.urls, locale) ?? DEFAULT_BOOKING_URL,
        urls: raw.urls,
        label: t('booking.cta', locale),
        sections: raw.sections,
      };
    },

    isEnabledFor(section: string, config: BookingConfig): boolean {
      return config.sections.includes(section);
    },
  };
}

export const bookingLoaders = createBookingLoaders();
