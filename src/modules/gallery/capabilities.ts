import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

export const galleryCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: '@/modules/gallery/loaders',
  seo: '@/modules/gallery/seo',
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});

export const galleryCapabilities = deriveModuleCapabilities(galleryCapabilityProviders);
