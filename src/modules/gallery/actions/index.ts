import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard, uuidField } from '@/core/action-contract';
import { galleryLoaders } from '@/modules/gallery/loaders';
import { galleryImages, galleryImageTranslations } from '@/modules/gallery/schema';
import { listGalleryInput, saveGalleryImageInput } from '@/modules/gallery/validation';

export const galleryActions = {
  listGallery: defineAction({
    input: listGalleryInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await galleryLoaders.ensureDefaults(input.sectionKey, input.entityId);
      return galleryLoaders.listAdminGallery(input.sectionKey, input.entityId);
    },
  }),

  saveGalleryImage: defineAction({
    input: saveGalleryImageInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { id, translations, ...data } = input;
      return db.transaction(async (tx) => {
        let imageId = id;
        if (imageId) {
          await tx.update(galleryImages).set({ ...data, updatedAt: new Date() })
            .where(eq(galleryImages.id, imageId));
        } else {
          const [row] = await tx.insert(galleryImages).values(data)
            .returning({ id: galleryImages.id });
          imageId = row.id;
        }

        // Une traduction vide n'a pas de valeur : on ne stocke que les
        // langues effectivement renseignées dans le formulaire admin.
        await tx.delete(galleryImageTranslations)
          .where(eq(galleryImageTranslations.imageId, imageId));
        const filled = translations.filter((item) => item.altText?.trim() || item.caption?.trim());
        if (filled.length > 0) {
          await tx.insert(galleryImageTranslations).values(
            filled.map((item) => ({ ...item, imageId })),
          );
        }
        return { id: imageId };
      });
    },
  }),

  deleteGalleryImage: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(galleryImages).where(eq(galleryImages.id, input.id));
      return { success: true };
    },
  }),
};
