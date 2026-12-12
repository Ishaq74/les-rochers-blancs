import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { mediaActions } from './actions';
import { mediaCapabilities, mediaCapabilityProviders } from './capabilities';

export const mediaPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: ['admin-panel'],
});

export const mediaModule: ModuleDefinition = {
  id: 'media',
  entity: 'media',
  capabilities: mediaCapabilities,
  capabilityProviders: mediaCapabilityProviders,
  presentations: mediaPresentations,
};

assertModuleCapabilityProviders(mediaModule);

export const mediaExports = {
  actions: mediaActions,
} as const;
