import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { galleryActions } from './actions';
import { galleryAdmin } from './admin';
import { galleryCapabilities, galleryCapabilityProviders } from './capabilities';
import { galleryI18n } from './i18n';
import { galleryLoaders } from './loaders';
import * as gallerySchema from './schema';

export const galleryPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default', 'section', 'standalone'],
  single: ['default'],
  ui: ['caption', 'admin-panel'],
});

export const galleryModule: ModuleDefinition = {
  id: 'gallery',
  entity: 'gallery_image',
  capabilities: galleryCapabilities,
  capabilityProviders: galleryCapabilityProviders,
  presentations: galleryPresentations,
};

assertModuleCapabilityProviders(galleryModule);

export const galleryExports = {
  actions: galleryActions,
  loaders: galleryLoaders,
  schema: gallerySchema,
  admin: galleryAdmin,
  i18n: galleryI18n,
} as const;
