import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { accountLoaders } from './loaders';

export const accountImplementation = {
  loaders: accountLoaders,
} as const satisfies ModuleImplementation;

export const accountCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});

export const accountCapabilities = deriveModuleCapabilities(
  accountCapabilityProviders,
  accountImplementation,
);
