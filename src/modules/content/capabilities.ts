import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

export const contentCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/content/loaders',
  localization: '@/core/catalogue',
  media: undefined,
  seo: '@/modules/content/seo',
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});

export const contentCapabilities = deriveModuleCapabilities(contentCapabilityProviders);
