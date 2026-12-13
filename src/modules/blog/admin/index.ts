export const blogAdmin = {
  resources: ['blog', 'blog-categories', 'comments'] as const,
} as const;

export { blogPostAdminResource, blogCategoryAdminResource } from './resource';
export type { BlogAdminResource, BlogAdminFilter } from './resource';
export { postTable, commentTable, categoryTable } from './columns';
export type { BlogPostTableResult } from './columns';
