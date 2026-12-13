import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as uploads from '@/core/uploads';
import { servicesActions } from './actions';
import { servicesLoaders } from './loaders';
import * as schema from './schema';
import * as seo from './seo';

export const servicesImplementation = {
  actions: servicesActions,
  loaders: servicesLoaders,
  schema,
  seo,
  catalogue,
  uploads,
  freshness,
} as const satisfies ModuleImplementation;

export const servicesCapabilityProviders = defineModuleCapabilityProviders({
  content: 'loaders',
  localization: 'catalogue',
  media: 'uploads',
  seo: 'seo',
  taxonomy: undefined,
  publication: 'loaders',
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

export const servicesCapabilities = deriveModuleCapabilities(servicesCapabilityProviders, servicesImplementation);
