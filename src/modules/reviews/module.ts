import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { reviewsActions } from './actions';
import { reviewAdmin } from './admin';
import { reviewCapabilityProviders } from './capabilities';
import { reviewI18n } from './i18n';
import { reviewsLoaders } from './loaders';
import * as reviewSchema from './schema';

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
  presentations: reviewPresentations,
});

assertModuleCapabilityProviders(reviewsModule);

export const reviewsExports = {
  actions: reviewsActions,
  loaders: reviewsLoaders,
  schema: reviewSchema,
  admin: reviewAdmin,
  i18n: reviewI18n,
} as const;
