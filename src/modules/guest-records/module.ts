import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { guestRecordCapabilityProviders, guestRecordImplementation } from './capabilities';

// Les vues de ce domaine sont des tableaux d'administration construits par
// src/core/admin-table : aucun composant de carte, liste ou fiche publique.
// Les déclarer sans rendu serait une déclaration orpheline.
export const guestRecordPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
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
