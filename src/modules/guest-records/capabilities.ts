import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const guestRecordCapabilities = defineModuleCapabilities({
  content: true,
  localization: false,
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

export const guestRecordCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/guest-records/actions',
  localization: undefined,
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
