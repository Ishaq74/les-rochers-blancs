import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const reviewCapabilities = defineModuleCapabilities({
  content: true,
  localization: false,
  media: false,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: true,
  cache: true,
  search: false,
  revisions: false,
  locks: false,
  notifications: false,
  audit: false,
});

export const reviewCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/reviews/actions',
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: '@/core/moderation',
  cache: '@/core/freshness',
  search: undefined,
  revisions: undefined,
  locks: undefined,
  notifications: undefined,
  audit: undefined,
});
