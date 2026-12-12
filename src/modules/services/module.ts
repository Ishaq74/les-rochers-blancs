import { assertModuleCapabilityProviders, defineModule, defineModulePresentations } from '@/core/modules';
import { servicesCapabilityProviders, servicesImplementation } from './capabilities';

export const servicesPresentations = defineModulePresentations({
  card: ['default', 'compact', 'featured', 'horizontal'],
  list: ['default', 'dense', 'search'],
  single: ['default', 'content', 'cocoon', 'reader'],
  ui: ['meta', 'view-toggle', 'reader-toggle', 'search-form'],
});

export const servicesModule = defineModule({
  id: 'services',
  entity: 'service',
  capabilityProviders: servicesCapabilityProviders,
  implementation: servicesImplementation,
  presentations: servicesPresentations,
});

assertModuleCapabilityProviders(servicesModule);

export const servicesExports = {
  actions: servicesImplementation.actions,
  loaders: servicesImplementation.loaders,
  schema: servicesImplementation.schema,
} as const;
