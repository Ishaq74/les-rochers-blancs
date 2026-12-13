import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { accountCapabilityProviders, accountImplementation } from './capabilities';

export const accountPresentations = defineModulePresentations({
  card: [],
  list: [],
  single: [],
  ui: ['account-overview'],
});

export const accountModule = defineModule({
  id: 'account',
  entity: 'account',
  capabilityProviders: accountCapabilityProviders,
  implementation: accountImplementation,
  presentations: accountPresentations,
});

assertModuleCapabilityProviders(accountModule);

export const accountExports = {
  loaders: accountImplementation.loaders,
} as const;
