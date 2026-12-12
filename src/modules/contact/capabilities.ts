import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const contactCapabilities = defineModuleCapabilities({
  content: false,
  localization: true,
  media: false,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: false,
  search: false,
});

export const contactCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: '@/core/catalogue',
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});
