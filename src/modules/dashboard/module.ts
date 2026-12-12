import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { dashboardCapabilityProviders, dashboardImplementation } from './capabilities';

export const dashboardPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const dashboardModule = defineModule({
  id: 'dashboard',
  entity: 'dashboard_stat',
  capabilityProviders: dashboardCapabilityProviders,
  implementation: dashboardImplementation,
  presentations: dashboardPresentations,
});

assertModuleCapabilityProviders(dashboardModule);

export const dashboardExports = {
  actions: dashboardImplementation.actions,
} as const;
