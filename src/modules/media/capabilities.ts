import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import * as uploads from '@/lib/uploads';
import { mediaActions } from './actions';

export const mediaImplementation = {
  actions: mediaActions,
  uploads,
} as const satisfies ModuleImplementation;

export const mediaCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: 'uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});

export const mediaCapabilities = deriveModuleCapabilities(mediaCapabilityProviders, mediaImplementation);
