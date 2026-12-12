import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { contactActions } from './actions';

export const contactImplementation = {
  actions: contactActions,
  catalogue,
} as const satisfies ModuleImplementation;

export const contactCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: 'catalogue',
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});

export const contactCapabilities = deriveModuleCapabilities(contactCapabilityProviders, contactImplementation);
