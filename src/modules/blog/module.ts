import {
  assertModuleCapabilityProviders,
  defineModulePresentations,
  type ModuleDefinition,
} from '@/core/modules';
import { blogActions } from './actions';
import { blogAdmin } from './admin';
import { blogCapabilities, blogCapabilityProviders } from './capabilities';
import { blogI18n } from './i18n';
import { blogLoaders } from './loaders';
import * as blogSchema from './schema';

export const blogPresentations = defineModulePresentations({
  card: ['default'],
  list: ['default', 'category', 'pagination'],
  single: ['default', 'engagement'],
  ui: ['meta', 'comment-form', 'comment-thread', 'category-admin'],
});

export const blogModule: ModuleDefinition = {
  id: 'blog',
  entity: 'blog_post',
  capabilities: blogCapabilities,
  capabilityProviders: blogCapabilityProviders,
  presentations: blogPresentations,
};

assertModuleCapabilityProviders(blogModule);

export const blogExports = {
  actions: blogActions,
  loaders: blogLoaders,
  schema: blogSchema,
  admin: blogAdmin,
  i18n: blogI18n,
} as const;
