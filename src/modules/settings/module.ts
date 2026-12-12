import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { settingsCapabilityProviders, settingsImplementation } from './capabilities';

export const settingsPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const settingsModule = defineModule({
  id: 'settings',
  entity: 'site_setting',
  capabilityProviders: settingsCapabilityProviders,
  implementation: settingsImplementation,
  presentations: settingsPresentations,
});

assertModuleCapabilityProviders(settingsModule);

export const settingsExports = {
  actions: settingsImplementation.actions,
} as const;
