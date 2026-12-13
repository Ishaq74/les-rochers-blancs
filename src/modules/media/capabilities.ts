import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import * as uploads from '@/core/uploads';
import { mediaActions } from './actions';
import { mediaLoaders } from './loaders';

export const mediaImplementation = {
  actions: mediaActions,
  loaders: mediaLoaders,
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
  search: 'loaders',
});

export const mediaCapabilities = deriveModuleCapabilities(mediaCapabilityProviders, mediaImplementation);
