import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as uploads from '@/core/uploads';
import { galleryActions } from './actions';
import { galleryAdmin } from './admin';
import { galleryI18n } from './i18n';
import { galleryLoaders } from './loaders';
import * as schema from './schema';
import * as seo from './seo';

export const galleryImplementation = {
  actions: galleryActions,
  loaders: galleryLoaders,
  schema,
  admin: galleryAdmin,
  i18n: galleryI18n,
  seo,
  uploads,
  freshness,
} as const satisfies ModuleImplementation;

export const galleryCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: 'uploads',
  seo: 'seo',
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

export const galleryCapabilities = deriveModuleCapabilities(galleryCapabilityProviders, galleryImplementation);
