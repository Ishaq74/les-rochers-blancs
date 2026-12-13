import { assertModuleCapabilityProviders, defineModule, defineModulePresentations } from '@/core/modules';
import { servicesCapabilityProviders, servicesImplementation } from './capabilities';

export const servicesPresentations = defineModulePresentations({
  // The list selects `default` for the grid toggle and `horizontal` for the
  // list toggle. `compact` and `featured` had no caller; wiring one would
  // change the listing layout, which is out of scope for this repair.
  card: ['default', 'horizontal'],
  // Search filters this same list (its control is the `search-form` UI) and
  // the shared services-list toggle exposes grid/list only. There is no
  // separate `dense` or `search` list renderer.
  list: ['default'],
  single: ['default', 'content', 'cocoon', 'reader'],
  // Category, status and reading time are already rendered by the detail and
  // reader views; the exported `meta` component had no second home, so it was
  // removed instead of being advertised as a variant.
  ui: ['view-toggle', 'reader-toggle', 'search-form'],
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
  admin: servicesImplementation.admin,
  schema: servicesImplementation.schema,
  seo: servicesImplementation.seo,
} as const;
