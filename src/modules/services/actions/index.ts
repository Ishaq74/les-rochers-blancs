import { defineAction } from 'astro:actions';
import { adminGuard } from '@/core/action-contract';
import { servicesLoaders } from '@/modules/services/loaders';

export const servicesActions = {

  listServices: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      return servicesLoaders.listServices();
    },
  }),

};

