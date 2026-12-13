import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { hotelCapabilityProviders, hotelImplementation } from './capabilities';

export const hotelPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const hotelModule = defineModule({
  id: 'hotel',
  entity: 'room',
  capabilityProviders: hotelCapabilityProviders,
  implementation: hotelImplementation,
  presentations: hotelPresentations,
});

assertModuleCapabilityProviders(hotelModule);

export const hotelExports = {
  actions: hotelImplementation.actions,
  loaders: hotelImplementation.loaders,
} as const;
