import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as moderation from '@/core/moderation';
import * as uploads from '@/core/uploads';
import { blogActions } from './actions';
import { postTable } from './admin';
import { blogI18n } from './i18n';
import { blogLoaders } from './loaders';
import * as schema from './schema';
import * as seo from './seo';

/** Toutes les dépendances concrètes du module blog, clés par nom de fournisseur. */
export const blogImplementation = {
  actions: blogActions,
  loaders: blogLoaders,
  schema,
  admin: postTable,
  i18n: blogI18n,
  seo,
  catalogue,
  uploads,
  freshness,
  moderation,
} as const satisfies ModuleImplementation;

export const blogCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: 'catalogue',
  media: 'uploads',
  seo: 'seo',
  taxonomy: 'actions',
  publication: 'loaders',
  comments: 'actions',
  moderation: 'moderation',
  cache: 'freshness',
  search: 'loaders',
});

export const blogCapabilities = deriveModuleCapabilities(blogCapabilityProviders, blogImplementation);
