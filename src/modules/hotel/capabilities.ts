import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as uploads from '@/core/uploads';
import { hotelActions } from './actions';
import { hotelLoaders } from './loaders';

export const hotelImplementation = {
  actions: hotelActions,
  loaders: hotelLoaders,
  catalogue,
  uploads,
  freshness,
} as const satisfies ModuleImplementation;

export const hotelCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: 'catalogue',
  media: 'uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: 'loaders',
});

export const hotelCapabilities = deriveModuleCapabilities(hotelCapabilityProviders, hotelImplementation);
