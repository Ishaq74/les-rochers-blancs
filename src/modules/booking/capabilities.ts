import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import { bookingActions } from './actions';
import { bookingLoaders } from './loaders';
import * as schema from './schema';

export const bookingImplementation = {
  actions: bookingActions,
  loaders: bookingLoaders,
  schema,
  catalogue,
  freshness,
} as const satisfies ModuleImplementation;

export const bookingCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: 'catalogue',
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

export const bookingCapabilities = deriveModuleCapabilities(bookingCapabilityProviders, bookingImplementation);
