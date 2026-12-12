import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const bookingCapabilities = defineModuleCapabilities({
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
});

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
