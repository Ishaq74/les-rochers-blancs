import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { freshness } from '@/core/freshness';
import { guestRecordsActions } from './actions';
import { guestRecordAdmin } from './admin';
import { guestRecordI18n } from './i18n';
import * as schema from './schema';

export const guestRecordImplementation = {
  actions: guestRecordsActions,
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
  search: undefined,
});

export const guestRecordCapabilities = deriveModuleCapabilities(
  guestRecordCapabilityProviders,
  guestRecordImplementation,
);
