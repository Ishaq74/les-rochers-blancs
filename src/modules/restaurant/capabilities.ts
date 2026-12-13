import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import * as uploads from '@/core/uploads';
import { restaurantActions } from './actions';
import { restaurantLoaders } from './loaders';

export const restaurantImplementation = {
  actions: restaurantActions,
  loaders: restaurantLoaders,
  catalogue,
  uploads,
} as const satisfies ModuleImplementation;

export const restaurantCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: 'catalogue',
  media: 'uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: 'loaders',
});

export const restaurantCapabilities = deriveModuleCapabilities(
  restaurantCapabilityProviders,
  restaurantImplementation,
);
