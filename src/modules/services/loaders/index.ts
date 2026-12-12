import { and, asc, eq } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { pickTranslation } from '@/core/localized-read';
import { services, serviceTranslations } from '@/modules/services/schema';

type Database = typeof defaultDb;

export function createServicesLoaders(database: Database = defaultDb) {
  return {
    async listServices() {
      const rows = await database.select().from(services).orderBy(asc(services.sortOrder));
      const translations = await database.select().from(serviceTranslations);
      return rows.map((row) => ({
        ...row,
        translations: translations.filter((item) => item.serviceId === row.id),
      }));
    },

    async listPublicServices(locale: string, search?: string) {
      const rows = await database
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.sortOrder));
      const translations = await database.select().from(serviceTranslations);
      const items = rows.map((row) => {
        const translation = pickTranslation(
          translations.filter((item) => item.serviceId === row.id),
          locale,
        );
        return {
          ...row,
          name: translation?.name ?? '',
          description: translation?.description ?? '',
          content: translation?.content ?? '',
          metaTitle: translation?.metaTitle ?? translation?.name ?? '',
          metaDescription: translation?.metaDescription ?? translation?.description ?? '',
        };
      });
      const query = search?.trim().toLowerCase();
      if (!query) return items;
      return items.filter((item) =>
        item.name.toLowerCase().includes(query)
        || item.description.toLowerCase().includes(query)
        || item.slug.toLowerCase().includes(query));
    },

    async getPublicServiceBySlug(slug: string, locale: string) {
      const [row] = await database
        .select()
        .from(services)
        .where(and(eq(services.slug, slug), eq(services.isActive, true)));
      if (!row) return null;
      const translations = await database
        .select()
        .from(serviceTranslations)
        .where(eq(serviceTranslations.serviceId, row.id));
      const translation = pickTranslation(translations, locale);
      return {
        ...row,
        name: translation?.name ?? '',
        description: translation?.description ?? '',
        content: translation?.content ?? '',
        metaTitle: translation?.metaTitle ?? translation?.name ?? '',
        metaDescription: translation?.metaDescription ?? translation?.description ?? '',
      };
    },
  };
}

export const servicesLoaders = createServicesLoaders();
