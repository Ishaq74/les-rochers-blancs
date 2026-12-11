import { and, asc, count, eq } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { defaultGalleryImages } from '@/modules/gallery/domain';
import { galleryImages } from '@/modules/gallery/schema';

type Database = typeof defaultDb;

export function createGalleryLoaders(database: Database = defaultDb) {
  return {
    async listAdminGallery(sectionKey: string, entityId?: string) {
      const conditions = entityId
        ? and(eq(galleryImages.sectionKey, sectionKey), eq(galleryImages.entityId, entityId))
        : eq(galleryImages.sectionKey, sectionKey);
      return database.select().from(galleryImages).where(conditions).orderBy(asc(galleryImages.sortOrder));
    },

    async listPublicGallery(sectionKey: string, entityId?: string) {
      const rows = await this.listAdminGallery(sectionKey, entityId);
      const active = rows.filter((row) => row.isActive);
      return active.length > 0 ? active : defaultGalleryImages(sectionKey);
    },

    async ensureDefaults(sectionKey: string, entityId?: string) {
      if (entityId) return;
      const [existing] = await database
        .select({ value: count() })
        .from(galleryImages)
        .where(eq(galleryImages.sectionKey, sectionKey));
      if ((existing?.value ?? 0) > 0) return;
      await database.insert(galleryImages).values(defaultGalleryImages(sectionKey));
    },
  };
}

export const galleryLoaders = createGalleryLoaders();
