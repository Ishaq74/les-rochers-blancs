import { asc } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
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
  };
}

export const servicesLoaders = createServicesLoaders();
