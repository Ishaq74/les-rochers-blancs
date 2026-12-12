import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { settingsActions } from './actions';
import { settingsCapabilities, settingsCapabilityProviders } from './capabilities';

export const settingsPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: ['admin-panel'],
});

export const settingsModule: ModuleDefinition = {
  id: 'settings',
  entity: 'site_setting',
  capabilities: settingsCapabilities,
  capabilityProviders: settingsCapabilityProviders,
  presentations: settingsPresentations,
};

assertModuleCapabilityProviders(settingsModule);

export const settingsExports = {
  actions: settingsActions,
} as const;
