import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminGuard, uuidField } from '@/core/action-contract';
import { galleryLoaders } from '@/modules/gallery/loaders';
import { galleryImages } from '@/modules/gallery/schema';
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
      const { id, ...data } = input;
      if (id) {
        await db.update(galleryImages).set({ ...data, updatedAt: new Date() })
          .where(eq(galleryImages.id, id));
        return { id };
      }
      const [row] = await db.insert(galleryImages).values(data)
        .returning({ id: galleryImages.id });
      return row;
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
