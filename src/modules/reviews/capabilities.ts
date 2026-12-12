import { defineModuleCapabilityProviders, deriveModuleCapabilities } from '@/core/modules';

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
});

export const reviewCapabilities = deriveModuleCapabilities(reviewCapabilityProviders);
