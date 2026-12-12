import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { restaurantActions } from './actions';
import { restaurantCapabilities, restaurantCapabilityProviders } from './capabilities';

export const restaurantPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['admin-panel'],
});

export const restaurantModule: ModuleDefinition = {
  id: 'restaurant',
  entity: 'restaurant_menu',
  capabilities: restaurantCapabilities,
  capabilityProviders: restaurantCapabilityProviders,
  presentations: restaurantPresentations,
};

assertModuleCapabilityProviders(restaurantModule);

export const restaurantExports = {
  actions: restaurantActions,
} as const;
