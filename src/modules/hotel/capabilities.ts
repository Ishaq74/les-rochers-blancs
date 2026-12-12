import * as catalogue from '@/core/catalogue';
import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import * as uploads from '@/lib/uploads';
import { hotelActions } from './actions';

export const hotelImplementation = {
  actions: hotelActions,
  catalogue,
  uploads,
  freshness,
} as const satisfies ModuleImplementation;

export const hotelCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: 'catalogue',
  media: 'uploads',
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

export const hotelCapabilities = deriveModuleCapabilities(hotelCapabilityProviders, hotelImplementation);
