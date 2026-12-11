import {
  assertModuleCapabilityProviders,
  defineModuleCapabilities,
  defineModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { servicesActions } from './actions';
import { servicesLoaders } from './loaders';
import * as servicesSchema from './schema';

const capabilities = defineModuleCapabilities({
  content: true,
  localization: true,
  media: true,
  seo: false,
  taxonomy: false,
  publication: true,
  comments: false,
  moderation: false,
  cache: true,
  search: false,
  revisions: false,
  locks: false,
  notifications: false,
  audit: false,
});

const capabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/services/loaders',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: '@/modules/services/loaders',
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
  revisions: undefined,
  locks: undefined,
  notifications: undefined,
  audit: undefined,
});

export const servicesPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['meta'],
});

export const servicesModule: ModuleDefinition = {
  id: 'services',
  entity: 'service',
  capabilities,
  capabilityProviders,
  presentations: servicesPresentations,
};

assertModuleCapabilityProviders(servicesModule);

export const servicesExports = {
  actions: servicesActions,
  loaders: servicesLoaders,
  schema: servicesSchema,
} as const;
