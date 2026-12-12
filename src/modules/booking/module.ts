import { assertModuleCapabilityProviders, defineModule, defineModulePresentations } from '@/core/modules';
import { bookingCapabilityProviders, bookingImplementation } from './capabilities';

export const bookingPresentations = defineModulePresentations({
  card: ['default'],
  list: [],
  single: ['default'],
  ui: ['cta', 'admin-panel'],
});

export const bookingModule = defineModule({
  id: 'booking',
  entity: 'booking_link',
  capabilityProviders: bookingCapabilityProviders,
  implementation: bookingImplementation,
  presentations: bookingPresentations,
});

assertModuleCapabilityProviders(bookingModule);

export const bookingExports = {
  actions: bookingImplementation.actions,
  loaders: bookingImplementation.loaders,
  schema: bookingImplementation.schema,
} as const;
