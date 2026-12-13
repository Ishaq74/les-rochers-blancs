import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as uploads from '@/core/uploads';
import { serviceTable } from './admin';
import { servicesActions } from './actions';
import { servicesLoaders } from './loaders';
import * as schema from './schema';
import * as seo from './seo';

export const servicesImplementation = {
  actions: servicesActions,
  loaders: servicesLoaders,
  admin: serviceTable,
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
  search: 'loaders',
});

export const servicesCapabilities = deriveModuleCapabilities(servicesCapabilityProviders, servicesImplementation);
