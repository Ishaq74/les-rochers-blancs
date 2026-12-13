import type { AdminTableDescriptor } from '@/core/admin-table';
import { t } from '@/core/i18n';
import type { blogLoaders } from '@/modules/blog/loaders';

type PostResult = Awaited<ReturnType<typeof blogLoaders.listAdminPosts>>;
type Post = PostResult['items'][number];
type Category = Awaited<ReturnType<typeof blogLoaders.listAdminCategories>>[number];
type Comment = Awaited<ReturnType<typeof blogLoaders.listAdminComments>>['items'][number];

export type BlogPostTableResult = PostResult & { categories: readonly Category[] };

export const postTable: AdminTableDescriptor<Post, BlogPostTableResult> = {
  columns: ({ lang }) => [
    { key: 'title', label: `${t('blog.table.title', lang)} (FR)` },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'status', label: t('common.status', lang) },
    { key: 'views', label: t('blog.table.views', lang) },
    { key: 'date', label: t('blog.table.date', lang) },
  ],
  filters: ({ lang, result }) => [
    {
      param: 'published',
      label: t('common.status', lang),
      options: [
        { value: '', label: t('blog.filterAll', lang) },
        { value: 'true', label: t('blog.filterPublished', lang) },
        { value: 'false', label: t('blog.filterDraft', lang) },
      ],
    },
    {
      param: 'category',
      label: t('blog.table.categories', lang),
      options: [
        { value: '', label: t('blog.filterAll', lang) },
        ...result.categories
          .filter((item) => item.isActive)
          .map((item) => ({
            value: item.id,
            label: item.translations?.find((tr) => tr.locale === 'fr')?.name || item.slug,
          })),
      ],
    },
  ],
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('common.edit', lang) },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (post, { lang }) => ({
    id: post.id,
    title: post.title || t('blog.untitled', lang),
    slug: post.slug,
    status: post.isPublished ? t('blog.publishedLabel', lang) : t('blog.draft', lang),
    views: String(post.viewsCount ?? 0),
    date: post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('fr-FR') : '—',
  }),
};

export const commentTable: AdminTableDescriptor<Comment> = {
  columns: ({ lang }) => [
    { key: 'author', label: t('comments.table.author', lang) },
    { key: 'email', label: t('contact.emailLabel', lang) },
    { key: 'comment', label: t('comments.table.comment', lang) },
    { key: 'article', label: t('comments.table.article', lang) },
    { key: 'status', label: t('comments.table.status', lang) },
    { key: 'date', label: t('comments.table.date', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'status',
    label: t('comments.table.status', lang),
    options: [
      { value: '', label: t('comments.filterAll', lang) },
      { value: 'pending', label: t('comments.status.pending', lang) },
      { value: 'approved', label: t('comments.status.approved', lang) },
      { value: 'rejected', label: t('comments.status.rejected', lang) },
    ],
  }],
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('common.view', lang) },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (item, { lang }) => ({
    id: item.id,
    author: item.authorName,
    email: item.authorEmail,
    comment: item.content.length > 80 ? `${item.content.slice(0, 80)}…` : item.content,
    article: item.postSlug || '—',
    status: t(`comments.status.${item.moderationState || 'pending'}`, lang),
    date: item.createdAt
      ? new Date(item.createdAt).toLocaleString('fr-FR', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        })
      : '—',
  }),
};

export const categoryTable: AdminTableDescriptor<Category> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('common.name', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'sortOrder', label: t('common.sortOrder', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  labels: ({ lang }) => ({
    actions: t('common.actions', lang),
    empty: t('blog.noItems', lang),
  }),
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('common.edit', lang) },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (category, { lang }) => ({
    id: category.id,
    name: category.translations?.find((row) => row.locale === 'fr')?.name || category.slug,
    slug: category.slug,
    sortOrder: String(category.sortOrder),
    status: category.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};
