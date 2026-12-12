import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { hotelActions } from './actions';
import { hotelCapabilities, hotelCapabilityProviders } from './capabilities';

export const hotelPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['admin-panel'],
});

export const hotelModule: ModuleDefinition = {
  id: 'hotel',
  entity: 'room',
  capabilities: hotelCapabilities,
  capabilityProviders: hotelCapabilityProviders,
  presentations: hotelPresentations,
};

assertModuleCapabilityProviders(hotelModule);

export const hotelExports = {
  actions: hotelActions,
} as const;
