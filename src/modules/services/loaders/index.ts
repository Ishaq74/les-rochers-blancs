import { and, asc, eq } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { pickTranslation } from '@/core/localized-read';
import { readPublic } from '@/core/public-read';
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
      const translations = await database.select().from(serviceTranslations);
      // Pas de pagination côté service : la page affiche la liste complète.
      const result = await readPublic({
        // Adaptateur de lecture : toutes les lignes actives, recherche en mémoire.
        loadRows: () => database
          .select()
          .from(services)
          .where(eq(services.isActive, true))
          .orderBy(asc(services.sortOrder)),
        locale,
        search,
        page: 1,
        limit: Number.MAX_SAFE_INTEGER,
        toLocalized: (row, resolvedLocale) => {
          const translation = pickTranslation(
            translations.filter((item) => item.serviceId === row.id),
            resolvedLocale,
          );
          return {
            ...row,
            name: translation?.name ?? '',
            description: translation?.description ?? '',
            content: translation?.content ?? '',
            metaTitle: translation?.metaTitle ?? translation?.name ?? '',
            metaDescription: translation?.metaDescription ?? translation?.description ?? '',
          };
        },
        matches: (item, query) => [item.name, item.description, item.slug]
          .some((value) => value.toLowerCase().includes(query)),
      });
      return result.items;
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
