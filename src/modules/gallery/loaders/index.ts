import { and, asc, count, eq, inArray } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { pickTranslation } from '@/core/localized-read';
import { freshnessFor } from '@/core/freshness';
import { defaultGalleryImages } from '@/modules/gallery/domain';
import { galleryImages, galleryImageTranslations } from '@/modules/gallery/schema';

type Database = typeof defaultDb;

export function createGalleryLoaders(database: Database = defaultDb) {
  const cache = freshnessFor(database, defaultDb);

  return {
    async listAdminGallery(sectionKey: string, entityId?: string, search = '') {
      const conditions = entityId
        ? and(eq(galleryImages.sectionKey, sectionKey), eq(galleryImages.entityId, entityId))
        : eq(galleryImages.sectionKey, sectionKey);
      const fetched = await database.select().from(galleryImages).where(conditions)
        .orderBy(asc(galleryImages.sortOrder));
      const needle = search.trim().toLowerCase();
      const rows = needle
        ? fetched.filter((row) => [row.imageUrl, row.altText, row.caption, row.sectionKey]
            .some((value) => value?.toLowerCase().includes(needle)))
        : fetched;
      if (rows.length === 0) return [];
      const translations = await database.select().from(galleryImageTranslations)
        .where(inArray(galleryImageTranslations.imageId, rows.map((row) => row.id)));
      return rows.map((row) => ({
        ...row,
        translations: translations.filter((item) => item.imageId === row.id),
      }));
    },

    async listPublicGallery(sectionKey: string, entityId?: string, locale?: string) {
      // La clé porte la section, l'entité et la langue : une galerie d'élément
      // ne peut jamais être confondue avec celle d'une autre chambre ou langue.
      const key = `gallery:${sectionKey}:${entityId ?? ''}:${locale ?? ''}`;
      return cache.read('cms', key, async () => {
        const conditions = [
          eq(galleryImages.sectionKey, sectionKey),
          eq(galleryImages.isActive, true),
        ];
        if (entityId) conditions.push(eq(galleryImages.entityId, entityId));
        const rows = await database.select().from(galleryImages).where(and(...conditions))
          .orderBy(asc(galleryImages.sortOrder));
        const source = rows.length > 0 ? rows : defaultGalleryImages(sectionKey);
        if (!locale) return source;

        const ids = source.map((image) => image.id).filter((id) => !id.startsWith('default-'));
        const translations = ids.length > 0
          ? await database.select().from(galleryImageTranslations)
              .where(inArray(galleryImageTranslations.imageId, ids))
          : [];
        return source.map((image) => {
          const translation = pickTranslation(
            translations.filter((item) => item.imageId === image.id),
            locale,
          );
          return {
            ...image,
            altText: translation?.altText || image.altText || '',
            caption: translation?.caption || image.caption || '',
          };
        });
      });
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
