import { defineModuleCapabilityProviders, defineModuleCapabilities } from '@/core/modules';

export const blogCapabilities = defineModuleCapabilities({
  content: true,
  localization: true,
  media: true,
  seo: true,
  taxonomy: true,
  publication: true,
  comments: true,
  moderation: true,
  cache: true,
  search: false,
});

export const blogCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/blog/actions',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: '@/components/seo/SEOHead.astro',
  taxonomy: '@/modules/blog/actions',
  publication: '@/modules/blog/loaders',
  comments: '@/modules/blog/actions',
  moderation: '@/core/moderation',
  cache: '@/core/freshness',
  search: undefined,
});
