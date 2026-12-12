import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { contactCapabilityProviders, contactImplementation } from './capabilities';

export const contactPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const contactModule = defineModule({
  id: 'contact',
  entity: 'contact_message',
  capabilityProviders: contactCapabilityProviders,
  implementation: contactImplementation,
  presentations: contactPresentations,
});

assertModuleCapabilityProviders(contactModule);

export const contactExports = {
  actions: contactImplementation.actions,
} as const;
