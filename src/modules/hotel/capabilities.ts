import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const hotelCapabilities = defineModuleCapabilities({
  content: true,
  localization: true,
  media: true,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: true,
  search: false,
});

export const hotelCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/hotel/actions',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: '@/core/freshness',
  search: undefined,
});
