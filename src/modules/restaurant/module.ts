import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { restaurantCapabilityProviders, restaurantImplementation } from './capabilities';

export const restaurantPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const restaurantModule = defineModule({
  id: 'restaurant',
  entity: 'restaurant_menu',
  capabilityProviders: restaurantCapabilityProviders,
  implementation: restaurantImplementation,
  presentations: restaurantPresentations,
});

assertModuleCapabilityProviders(restaurantModule);

export const restaurantExports = {
  actions: restaurantImplementation.actions,
  loaders: restaurantImplementation.loaders,
} as const;
