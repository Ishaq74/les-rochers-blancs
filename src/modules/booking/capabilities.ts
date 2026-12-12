import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

export const bookingCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/booking/actions',
  localization: '@/core/catalogue',
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});

export const bookingCapabilities = deriveModuleCapabilities(bookingCapabilityProviders);
