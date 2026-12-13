import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { mediaCapabilityProviders, mediaImplementation } from './capabilities';

export const mediaPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const mediaModule = defineModule({
  id: 'media',
  entity: 'media',
  capabilityProviders: mediaCapabilityProviders,
  implementation: mediaImplementation,
  presentations: mediaPresentations,
});

assertModuleCapabilityProviders(mediaModule);

export const mediaExports = {
  actions: mediaImplementation.actions,
  loaders: mediaImplementation.loaders,
} as const;
