import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import { settingsActions } from './actions';
import { settingsLoaders } from './loaders';

export const settingsImplementation = {
  actions: settingsActions,
  loaders: settingsLoaders,
  freshness,
} as const satisfies ModuleImplementation;

export const settingsCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

export const settingsCapabilities = deriveModuleCapabilities(settingsCapabilityProviders, settingsImplementation);
