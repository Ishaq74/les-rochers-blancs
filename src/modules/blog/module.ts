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
  card: ['default', 'compact', 'featured', 'horizontal'],
  list: ['default', 'dense', 'search', 'category', 'pagination'],
  single: ['default', 'reader', 'engagement'],
  ui: ['meta', 'comment-form', 'comment-thread', 'category-admin', 'view-toggle', 'reader-toggle', 'search-form'],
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
