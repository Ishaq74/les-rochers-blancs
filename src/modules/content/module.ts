import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { contentCapabilityProviders, contentImplementation } from './capabilities';

export const contentPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['opening-hours', 'theme-css'],
});

export const contentModule = defineModule({
  id: 'content',
  entity: 'cms_content',
  capabilityProviders: contentCapabilityProviders,
  implementation: contentImplementation,
  presentations: contentPresentations,
});

assertModuleCapabilityProviders(contentModule);

export const contentExports = {
  actions: contentImplementation.actions,
  loaders: contentImplementation.loaders,
  schema: contentImplementation.schema,
  admin: contentImplementation.admin,
  i18n: contentImplementation.i18n,
} as const;
