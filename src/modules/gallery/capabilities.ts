import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const galleryCapabilities = defineModuleCapabilities({
  content: false,
  localization: false,
  media: true,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: true,
  search: false,
});

export const galleryCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: '@/modules/gallery/loaders',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});
