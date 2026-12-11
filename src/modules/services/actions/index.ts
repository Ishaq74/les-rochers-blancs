import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { adminGuard, localeField, uuidField } from '@/core/action-contract';
import * as schema from '@/db/schema';
import { saveServiceInput } from '@/modules/services/validation';
import { servicesLoaders } from '@/modules/services/loaders';

export const servicesActions = {

  listServices: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      return servicesLoaders.listServices();
    },
  }),

  saveService: defineAction({
    input: saveServiceInput,
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { translations, id, ...data } = input;

      return db.transaction(async (tx) => {
        let serviceId: string;

        if (id) {
          await tx.update(schema.services).set({ ...data, updatedAt: new Date() }).where(eq(schema.services.id, id));
          serviceId = id;
          await tx.delete(schema.serviceTranslations).where(eq(schema.serviceTranslations.serviceId, id));
        } else {
          const [row] = await tx.insert(schema.services).values(data).returning({ id: schema.services.id });
          serviceId = row.id;
        }

        if (translations.length > 0) {
          await tx.insert(schema.serviceTranslations).values(
            translations.map(t => ({ ...t, serviceId }))
          );
        }
        return { id: serviceId };
      });
    },
  }),

  deleteService: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.services).where(eq(schema.services.id, input.id));
      return { success: true };
    },
  }),

  // -------------------------------------------------
};

