import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { contactActions } from './actions';
import { contactCapabilities, contactCapabilityProviders } from './capabilities';

export const contactPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: ['form'],
});

export const contactModule: ModuleDefinition = {
  id: 'contact',
  entity: 'contact_message',
  capabilities: contactCapabilities,
  capabilityProviders: contactCapabilityProviders,
  presentations: contactPresentations,
};

assertModuleCapabilityProviders(contactModule);

export const contactExports = {
  actions: contactActions,
} as const;
