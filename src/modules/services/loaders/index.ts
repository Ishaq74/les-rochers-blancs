import { and, asc, eq, ilike, inArray, or, type SQL } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { escapeLikePattern, pickTranslation } from '@/core/localized-read';
import { readPublic } from '@/core/public-read';
import { averageFrom100 } from '@/modules/reviews/domain';
import { serviceReviews } from '@/modules/reviews/schema';
import { services, serviceTranslations } from '@/modules/services/schema';

type Database = typeof defaultDb;
type AdminServiceSort = 'name:asc' | 'name:desc' | 'sortOrder:asc';

function adminServiceSort(value: string | undefined): AdminServiceSort {
  return value === 'name:desc' || value === 'sortOrder:asc' ? value : 'name:asc';
}

export function createServicesLoaders(database: Database = defaultDb) {
  /** Notes agrégées depuis les seuls avis approuvés, sans écrire dans la table. */
  async function ratingsFor(serviceIds: string[]) {
    if (serviceIds.length === 0) {
      return new Map<string, { ratingAverage: number; ratingCount: number }>();
    }
    const rows = await database
      .select({ serviceId: serviceReviews.serviceId, rating: serviceReviews.rating })
      .from(serviceReviews)
      .where(and(
        eq(serviceReviews.moderationState, 'approved'),
        inArray(serviceReviews.serviceId, serviceIds),
      ));
    const grouped = new Map<string, number[]>();
    for (const row of rows) {
      grouped.set(row.serviceId, [...(grouped.get(row.serviceId) ?? []), row.rating * 100]);
    }
    return new Map(
      [...grouped].map(([serviceId, values]) => {
        const { average100, count } = averageFrom100(values);
        return [serviceId, { ratingAverage: average100 / 100, ratingCount: count }] as const;
      }),
    );
  }

  async function readServices(locale: string, search: string | undefined, page: number, limit: number) {
    const translations = await database.select().from(serviceTranslations);
    const result = await readPublic({
      loadRows: () => database
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.sortOrder)),
      locale,
      search,
      page,
      limit,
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
    const ratings = await ratingsFor(result.items.map((item) => item.id).filter(Boolean) as string[]);
    return {
      ...result,
      items: result.items.map((item) => ({
        ...item,
        ratingAverage: ratings.get(item.id ?? '')?.ratingAverage ?? 0,
        ratingCount: ratings.get(item.id ?? '')?.ratingCount ?? 0,
      })),
    };
  }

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
      const result = await readServices(locale, search, 1, Number.MAX_SAFE_INTEGER);
      return result.items;
    },

    /** Lecture publique paginée : la page ne fait que transmettre page et limites. */
    async listPublicServicesPage(
      locale: string,
      search?: string,
      page = 1,
      limit = 9,
    ) {
      const [result, all] = await Promise.all([
        readServices(locale, search, page, limit),
        readServices(locale, search, 1, Number.MAX_SAFE_INTEGER),
      ]);
      return {
        items: result.items,
        all: all.items,
        meta: {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
        },
      };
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
      const rating = (await ratingsFor([row.id])).get(row.id);
      return {
        ...row,
        name: translation?.name ?? '',
        description: translation?.description ?? '',
        content: translation?.content ?? '',
        metaTitle: translation?.metaTitle ?? translation?.name ?? '',
        metaDescription: translation?.metaDescription ?? translation?.description ?? '',
        ratingAverage: rating?.ratingAverage ?? 0,
        ratingCount: rating?.ratingCount ?? 0,
      };
    },
  };
}

export const servicesLoaders = createServicesLoaders();
