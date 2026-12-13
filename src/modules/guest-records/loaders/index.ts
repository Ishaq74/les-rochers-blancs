import { count, desc, ilike, or } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { clients } from '@/db/schema';
import { escapeLikePattern, paginate } from '@/core/localized-read';

type Database = typeof defaultDb;

export function createGuestRecordsLoaders(database: Database = defaultDb) {
  return {
    async listAdminClients(options: { search?: string; page?: number; limit?: number } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const condition = query
        ? or(
            ilike(clients.firstName, `%${query}%`),
            ilike(clients.lastName, `%${query}%`),
            ilike(clients.email, `%${query}%`),
            ilike(clients.company, `%${query}%`),
          )
        : undefined;

      const items = await database
        .select()
        .from(clients)
        .where(condition)
        .orderBy(desc(clients.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(clients).where(condition);

      return {
        items,
        total: total.value,
        page,
        totalPages: Math.ceil(total.value / limit),
      };
    },
  };
}

export const guestRecordsLoaders = createGuestRecordsLoaders();
