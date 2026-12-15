import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { invoicingActions } from './actions';
import { invoicingLoaders } from './loaders';
import * as schema from './schema';

export const invoicingImplementation = {
  actions: invoicingActions,
  loaders: invoicingLoaders,
  schema,
} as const satisfies ModuleImplementation;

export const invoicingCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: 'loaders',
});

export const invoicingCapabilities = deriveModuleCapabilities(
  invoicingCapabilityProviders,
  invoicingImplementation,
);
