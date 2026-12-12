import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { reviewsActions } from './actions';
import { reviewAdmin } from './admin';
import { reviewCapabilities, reviewCapabilityProviders } from './capabilities';
import { reviewI18n } from './i18n';
import { reviewsLoaders } from './loaders';
import * as reviewSchema from './schema';

export const reviewPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['star-rating', 'review-form', 'review-stats', 'review-sign-in'],
});

export const reviewsModule: ModuleDefinition = {
  id: 'reviews',
  entity: 'review',
  capabilities: reviewCapabilities,
  capabilityProviders: reviewCapabilityProviders,
  presentations: reviewPresentations,
};

assertModuleCapabilityProviders(reviewsModule);

export const reviewsExports = {
  actions: reviewsActions,
  loaders: reviewsLoaders,
  schema: reviewSchema,
  admin: reviewAdmin,
  i18n: reviewI18n,
} as const;
