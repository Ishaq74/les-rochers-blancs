import { assertModuleCapabilityProviders, defineModulePresentations, type ModuleDefinition } from '@/core/modules';
import { servicesActions } from './actions';
import { servicesCapabilities, servicesCapabilityProviders } from './capabilities';
import { servicesLoaders } from './loaders';
import * as servicesSchema from './schema';

export const servicesPresentations = defineModulePresentations({
  card: ['default', 'compact', 'featured', 'horizontal'],
  list: ['default', 'dense', 'search'],
  single: ['default', 'content', 'cocoon', 'reader'],
  ui: ['meta', 'view-toggle', 'reader-toggle', 'search-form'],
});

export const servicesModule: ModuleDefinition = {
  id: 'services',
  entity: 'service',
  capabilities: servicesCapabilities,
  capabilityProviders: servicesCapabilityProviders,
  presentations: servicesPresentations,
};

assertModuleCapabilityProviders(servicesModule);

export const servicesExports = {
  actions: servicesActions,
  loaders: servicesLoaders,
  schema: servicesSchema,
} as const;
