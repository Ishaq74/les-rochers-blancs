import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const dashboardCapabilities = defineModuleCapabilities({
  content: false,
  localization: false,
  media: false,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: false,
  search: false,
});

export const dashboardCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});
