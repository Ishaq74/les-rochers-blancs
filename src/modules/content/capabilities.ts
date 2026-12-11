import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const contentCapabilities = defineModuleCapabilities({
  content: true,
  localization: true,
  media: false,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: true,
  search: false,
  revisions: false,
  locks: false,
  notifications: false,
  audit: false,
});

export const contentCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/content/loaders',
  localization: '@/core/catalogue',
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
  revisions: undefined,
  locks: undefined,
  notifications: undefined,
  audit: undefined,
});
