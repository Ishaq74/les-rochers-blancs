import { and, asc, eq, ilike, inArray, or, type SQL } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { escapeLikePattern, pickTranslation } from '@/core/localized-read';
import { readPublic } from '@/core/public-read';
import { services, serviceTranslations } from '@/modules/services/schema';

type Database = typeof defaultDb;
type AdminServiceSort = 'name:asc' | 'name:desc' | 'sortOrder:asc';

function adminServiceSort(value: string | undefined): AdminServiceSort {
  return value === 'name:desc' || value === 'sortOrder:asc' ? value : 'name:asc';
}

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

    /**
     * Liste d'administration des services : recherche et tri portés par l'URL.
     * Les traductions restent sur la ligne pour l'éditeur.
     */
    async listAdminServices(options: { search?: string; sortOrder?: string } = {}) {
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const sort = adminServiceSort(options.sortOrder);

      let condition: SQL | undefined;
      if (query) {
        const matches = await database
          .select({ serviceId: serviceTranslations.serviceId })
          .from(serviceTranslations)
          .where(ilike(serviceTranslations.name, `%${query}%`));
        condition = or(
          ilike(services.slug, `%${query}%`),
          inArray(services.id, matches.map((row) => row.serviceId)),
        );
      }

      const rows = await database.select().from(services).where(condition);
      const translations = await database.select().from(serviceTranslations);
      const items = rows.map((row) => {
        const rowTranslations = translations.filter((item) => item.serviceId === row.id);
        return {
          ...row,
          name: pickTranslation(rowTranslations, 'fr')?.name ?? '',
          translations: rowTranslations,
        };
      });

      if (sort === 'sortOrder:asc') {
        items.sort((a, b) => a.sortOrder - b.sortOrder);
      } else if (sort === 'name:desc') {
        items.sort((a, b) => b.name.localeCompare(a.name));
      } else {
        items.sort((a, b) => a.name.localeCompare(b.name));
      }

      return { items };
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
