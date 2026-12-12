import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { reviewCapabilityProviders, reviewImplementation } from './capabilities';

export const reviewPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['star-rating', 'review-form', 'review-stats', 'review-sign-in'],
});

export const reviewsModule = defineModule({
  id: 'reviews',
  entity: 'review',
  capabilityProviders: reviewCapabilityProviders,
  implementation: reviewImplementation,
  presentations: reviewPresentations,
});

assertModuleCapabilityProviders(reviewsModule);

export const reviewsExports = {
  actions: reviewImplementation.actions,
  loaders: reviewImplementation.loaders,
  schema: reviewImplementation.schema,
  admin: reviewImplementation.admin,
  i18n: reviewImplementation.i18n,
} as const;
