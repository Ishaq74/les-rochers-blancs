import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const settingsCapabilities = defineModuleCapabilities({
  content: false,
  localization: false,
  media: false,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: true,
  search: false,
});

export const settingsCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});
