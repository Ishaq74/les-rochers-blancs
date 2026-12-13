import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import { guestRecordsActions } from './actions';
import { guestRecordAdmin } from './admin';
import { guestRecordI18n } from './i18n';
import { guestRecordsLoaders } from './loaders';
import * as schema from './schema';

export const guestRecordImplementation = {
  actions: guestRecordsActions,
  loaders: guestRecordsLoaders,
  schema,
  admin: guestRecordAdmin,
  i18n: guestRecordI18n,
  freshness,
} as const satisfies ModuleImplementation;

export const guestRecordCapabilityProviders = defineModuleCapabilityProviders({
  content: 'actions',
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: 'loaders',
});

export const guestRecordCapabilities = deriveModuleCapabilities(
  guestRecordCapabilityProviders,
  guestRecordImplementation,
);
