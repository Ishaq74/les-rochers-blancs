import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { guestRecordAdmin } from './admin';
import { guestRecordCapabilities, guestRecordCapabilityProviders } from './capabilities';
import { guestRecordI18n } from './i18n';
import * as guestRecordSchema from './schema';
import { guestRecordsActions } from './actions';

export const guestRecordPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: [],
});

export const guestRecordsModule: ModuleDefinition = {
  id: 'guest-records',
  entity: 'client',
  capabilities: guestRecordCapabilities,
  capabilityProviders: guestRecordCapabilityProviders,
  presentations: guestRecordPresentations,
};

assertModuleCapabilityProviders(guestRecordsModule);

export const guestRecordsExports = {
  actions: guestRecordsActions,
  schema: guestRecordSchema,
  admin: guestRecordAdmin,
  i18n: guestRecordI18n,
} as const;
