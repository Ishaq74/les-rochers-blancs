import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { blogCapabilityProviders, blogImplementation } from './capabilities';

export const blogPresentations = defineModulePresentations({
  card: ['default', 'compact', 'featured', 'horizontal'],
  list: ['default', 'dense', 'search', 'category', 'pagination'],
  single: ['default', 'reader', 'engagement'],
  ui: ['meta', 'comment-form', 'comment-thread', 'category-admin', 'view-toggle', 'reader-toggle', 'search-form'],
});

export const blogModule = defineModule({
  id: 'blog',
  entity: 'blog_post',
  capabilityProviders: blogCapabilityProviders,
  implementation: blogImplementation,
  presentations: blogPresentations,
});

assertModuleCapabilityProviders(blogModule);

export const blogExports = {
  actions: blogImplementation.actions,
  loaders: blogImplementation.loaders,
  schema: blogImplementation.schema,
  admin: blogImplementation.admin,
  i18n: blogImplementation.i18n,
} as const;
