import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { contentActions } from './actions';
import { contentAdmin } from './admin';
import { contentCapabilities, contentCapabilityProviders } from './capabilities';
import { contentI18n } from './i18n';
import { contentLoaders } from './loaders';
import * as contentSchema from './schema';

export const contentPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default'],
  single: ['default'],
  ui: ['opening-hours', 'theme-css'],
});

export const contentModule: ModuleDefinition = {
  id: 'content',
  entity: 'cms_content',
  capabilities: contentCapabilities,
  capabilityProviders: contentCapabilityProviders,
  presentations: contentPresentations,
};

assertModuleCapabilityProviders(contentModule);

export const contentExports = {
  actions: contentActions,
  loaders: contentLoaders,
  schema: contentSchema,
  admin: contentAdmin,
  i18n: contentI18n,
} as const;
