import { assertModuleCapabilityProviders, defineModulePresentations, type ModuleDefinition } from '@/core/modules';
import { servicesActions } from './actions';
import { servicesCapabilities, servicesCapabilityProviders } from './capabilities';
import { servicesLoaders } from './loaders';
import * as servicesSchema from './schema';

export const servicesPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default', 'content', 'cocoon'],
  ui: ['meta'],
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
