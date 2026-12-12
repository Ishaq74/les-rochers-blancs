import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { galleryCapabilityProviders, galleryImplementation } from './capabilities';

export const galleryPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default', 'section', 'standalone'],
  single: ['default'],
  ui: ['caption', 'admin-panel'],
});

export const galleryModule = defineModule({
  id: 'gallery',
  entity: 'gallery_image',
  capabilityProviders: galleryCapabilityProviders,
  implementation: galleryImplementation,
  presentations: galleryPresentations,
});

assertModuleCapabilityProviders(galleryModule);

export const galleryExports = {
  actions: galleryImplementation.actions,
  loaders: galleryImplementation.loaders,
  schema: galleryImplementation.schema,
  admin: galleryImplementation.admin,
  i18n: galleryImplementation.i18n,
} as const;
