import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const servicesCapabilities = defineModuleCapabilities({
  content: true,
  localization: true,
  media: true,
  seo: false,
  taxonomy: false,
  publication: true,
  comments: false,
  moderation: false,
  cache: true,
  search: false,
});

export const servicesCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/services/loaders',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: '@/modules/services/loaders',
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});
