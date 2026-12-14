import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { invoicingCapabilityProviders, invoicingImplementation } from './capabilities';

export const invoicingPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: [],
});

export const invoicingModule = defineModule({
  id: 'invoicing',
  entity: 'invoice',
  capabilityProviders: invoicingCapabilityProviders,
  implementation: invoicingImplementation,
  presentations: invoicingPresentations,
});

assertModuleCapabilityProviders(invoicingModule);

export const invoicingExports = {
  actions: invoicingImplementation.actions,
  loaders: invoicingImplementation.loaders,
  schema: invoicingImplementation.schema,
} as const;
