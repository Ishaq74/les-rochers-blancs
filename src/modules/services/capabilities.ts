import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

export const servicesCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/services/loaders',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: '@/modules/services/seo',
  taxonomy: undefined,
  publication: '@/modules/services/loaders',
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});

export const servicesCapabilities = deriveModuleCapabilities(servicesCapabilityProviders);
