import { and, asc, count, desc, eq, ilike, type SQL } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { media } from '@/db/schema';
import { escapeLikePattern, paginate } from '@/core/localized-read';

type Database = typeof defaultDb;

export interface AdminMediaOptions {
  page?: number;
  limit?: number;
  search?: string;
  folder?: string;
  sort?: string;
}

const FOLDERS = ['general', 'rooms', 'restaurant', 'blog', 'partners'] as const;

function orderBy(sort: string | undefined): SQL {
  switch (sort) {
    case 'createdAt_asc': return asc(media.createdAt);
    case 'originalFilename_asc': return asc(media.originalFilename);
    case 'originalFilename_desc': return desc(media.originalFilename);
    case 'fileSize_desc': return desc(media.fileSize);
    case 'fileSize_asc': return asc(media.fileSize);
    default: return desc(media.createdAt);
  }
}

export function createMediaLoaders(database: Database = defaultDb) {
  return {
    async listAdminMedia(options: AdminMediaOptions = {}) {
      const page = Math.max(1, options.page ?? 1);
      const limit = Math.max(1, options.limit ?? 30);
      const { offset } = paginate(page, limit);
      const conditions: SQL[] = [];
      const folder = FOLDERS.find((value) => value === options.folder);
      if (folder) conditions.push(eq(media.folder, folder));
      const query = options.search?.trim() ?? '';
      if (query) conditions.push(ilike(media.originalFilename, `%${escapeLikePattern(query)}%`));
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await database
        .select({
          id: media.id,
          filename: media.filename,
          originalFilename: media.originalFilename,
          fileUrl: media.fileUrl,
          fileType: media.fileType,
          fileSize: media.fileSize,
          altText: media.altText,
          folder: media.folder,
          createdAt: media.createdAt,
        })
        .from(media)
        .where(where)
        .orderBy(orderBy(options.sort))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(media).where(where);
      const value = total?.value ?? 0;

      return { items, total: value, page, totalPages: Math.ceil(value / limit) };
    },
  };
}

export const mediaLoaders = createMediaLoaders();
