import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

export const blogCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/blog/actions',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: '@/modules/blog/seo',
  taxonomy: '@/modules/blog/actions',
  publication: '@/modules/blog/loaders',
  comments: '@/modules/blog/actions',
  moderation: '@/core/moderation',
  cache: '@/core/freshness',
  search: undefined,
});

export const blogCapabilities = deriveModuleCapabilities(blogCapabilityProviders);
