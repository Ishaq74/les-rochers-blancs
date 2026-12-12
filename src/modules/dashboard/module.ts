import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { dashboardActions } from './actions';
import { dashboardCapabilities, dashboardCapabilityProviders } from './capabilities';

export const dashboardPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: ['admin-panel'],
});

export const dashboardModule: ModuleDefinition = {
  id: 'dashboard',
  entity: 'dashboard_stat',
  capabilities: dashboardCapabilities,
  capabilityProviders: dashboardCapabilityProviders,
  presentations: dashboardPresentations,
};

assertModuleCapabilityProviders(dashboardModule);

export const dashboardExports = {
  actions: dashboardActions,
} as const;
