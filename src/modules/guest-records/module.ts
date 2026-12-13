import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { guestRecordCapabilityProviders, guestRecordImplementation } from './capabilities';

export const guestRecordPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: [],
});

export const guestRecordsModule = defineModule({
  id: 'guest-records',
  entity: 'client',
  capabilityProviders: guestRecordCapabilityProviders,
  implementation: guestRecordImplementation,
  presentations: guestRecordPresentations,
});

assertModuleCapabilityProviders(guestRecordsModule);

export const guestRecordsExports = {
  actions: guestRecordImplementation.actions,
  loaders: guestRecordImplementation.loaders,
  schema: guestRecordImplementation.schema,
  admin: guestRecordImplementation.admin,
  i18n: guestRecordImplementation.i18n,
} as const;
