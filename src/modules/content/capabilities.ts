import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import { contentActions } from './actions';
import { contentAdmin } from './admin';
import { contentI18n } from './i18n';
import { contentLoaders } from './loaders';
import * as schema from './schema';
import * as seo from './seo';

export const contentImplementation = {
  actions: contentActions,
  loaders: contentLoaders,
  schema,
  admin: contentAdmin,
  i18n: contentI18n,
  seo,
  catalogue,
  freshness,
} as const satisfies ModuleImplementation;

export const contentCapabilityProviders = defineModuleCapabilityProviders({
  content: 'loaders',
  localization: 'catalogue',
  media: undefined,
  seo: 'seo',
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

export const contentCapabilities = deriveModuleCapabilities(contentCapabilityProviders, contentImplementation);
