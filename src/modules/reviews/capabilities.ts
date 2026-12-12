import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as moderation from '@/core/moderation';
import { reviewsActions } from './actions';
import { reviewAdmin } from './admin';
import { reviewI18n } from './i18n';
import { reviewsLoaders } from './loaders';
import * as schema from './schema';

export const reviewImplementation = {
  actions: reviewsActions,
  loaders: reviewsLoaders,
  schema,
  admin: reviewAdmin,
  i18n: reviewI18n,
  moderation,
  freshness,
} as const satisfies ModuleImplementation;

export const reviewCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: 'moderation',
  cache: 'freshness',
  search: undefined,
});

export const reviewCapabilities = deriveModuleCapabilities(reviewCapabilityProviders, reviewImplementation);
