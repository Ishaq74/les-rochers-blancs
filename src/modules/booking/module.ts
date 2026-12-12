import { assertModuleCapabilityProviders, defineModulePresentations, type ModuleDefinition } from '@/core/modules';
import { bookingActions } from './actions';
import { bookingCapabilities, bookingCapabilityProviders } from './capabilities';
import { bookingLoaders } from './loaders';
import * as bookingSchema from './schema';

export const bookingPresentations = defineModulePresentations({
  card: ['default'],
  list: [],
  single: ['default'],
  ui: ['cta', 'admin-panel'],
});

export const bookingModule: ModuleDefinition = {
  id: 'booking',
  entity: 'booking_link',
  capabilities: bookingCapabilities,
  capabilityProviders: bookingCapabilityProviders,
  presentations: bookingPresentations,
};

assertModuleCapabilityProviders(bookingModule);

export const bookingExports = {
  actions: bookingActions,
  loaders: bookingLoaders,
  schema: bookingSchema,
} as const;
