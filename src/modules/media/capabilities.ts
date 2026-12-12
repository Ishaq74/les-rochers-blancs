import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const mediaCapabilities = defineModuleCapabilities({
  content: false,
  localization: false,
  media: true,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: false,
  search: false,
});

export const mediaCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: '@/lib/uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});
