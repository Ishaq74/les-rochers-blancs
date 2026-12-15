import type { AdminTableDescriptor } from '@/core/admin-table';
import { t } from '@/core/i18n';
import type { reviewsLoaders } from '@/modules/reviews/loaders';

type Review = Awaited<ReturnType<typeof reviewsLoaders.listAdminReviews>>['items'][number];
type Vote = Awaited<ReturnType<typeof reviewsLoaders.listAdminHelpfulVotes>>['items'][number];

export const reviewTable: AdminTableDescriptor<Review> = {
  columns: ({ lang }) => [
    { key: 'rating', label: t('reviews.table.rating', lang) },
    { key: 'review', label: t('reviews.table.review', lang) },
    { key: 'target', label: t('reviews.table.target', lang) },
    { key: 'status', label: t('comments.table.status', lang) },
    { key: 'date', label: t('reviews.table.date', lang) },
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
    { kind: 'approve', label: t('reviews.table.approve', lang) },
    { kind: 'reject', label: t('reviews.table.reject', lang) },
    { kind: 'delete', label: t('reviews.table.delete', lang) },
  ],
  formatRow: (item, { lang }) => ({
    id: JSON.stringify({ kind: 'review', id: item.id, targetId: item.targetId, state: item.state }),
    rating: '★'.repeat(item.rating),
    review: item.body || '—',
    target: item.kind,
    status: t(`comments.status.${item.state || 'pending'}`, lang),
    date: new Date(item.createdAt).toLocaleDateString('fr-FR'),
  }),
};

export const helpfulVoteTable: AdminTableDescriptor<Vote> = {
  columns: ({ lang }) => [
    { key: 'user', label: t('reviews.table.user', lang) },
    { key: 'target', label: t('reviews.table.target', lang) },
    { key: 'reviewId', label: t('reviews.table.reviewId', lang) },
  ],
  rowActions: ({ lang }) => [
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (vote) => ({
    id: JSON.stringify({
      kind: 'vote', reviewId: vote.reviewId, userId: vote.userId,
    }),
    user: vote.userName,
    target: vote.kind,
    reviewId: vote.reviewId,
  }),
};
