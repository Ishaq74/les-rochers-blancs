import { defineModuleCapabilities, defineModuleCapabilityProviders } from '@/core/modules';

export const restaurantCapabilities = defineModuleCapabilities({
  content: true,
  localization: true,
  media: true,
  seo: false,
  taxonomy: false,
  publication: false,
  comments: false,
  moderation: false,
  cache: false,
  search: false,
});

export const restaurantCapabilityProviders = defineModuleCapabilityProviders({
  content: '@/modules/restaurant/actions',
  localization: '@/core/catalogue',
  media: '@/lib/uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});
