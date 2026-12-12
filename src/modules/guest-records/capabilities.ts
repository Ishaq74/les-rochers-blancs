import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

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
});

export const guestRecordCapabilities = deriveModuleCapabilities(guestRecordCapabilityProviders);
