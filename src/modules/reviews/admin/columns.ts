import type { AdminTableDescriptor } from '@/core/admin-table';
import { t } from '@/core/i18n';
import type { reviewsLoaders } from '@/modules/reviews/loaders';

type Review = Awaited<ReturnType<typeof reviewsLoaders.listAdminPendingReviews>>['items'][number];
type Vote = Awaited<ReturnType<typeof reviewsLoaders.listAdminHelpfulVotes>>['items'][number];

export const reviewTable: AdminTableDescriptor<Review> = {
  columns: ({ lang }) => [
    { key: 'rating', label: t('reviews.table.rating', lang) },
    { key: 'review', label: t('reviews.table.review', lang) },
    { key: 'target', label: t('reviews.table.target', lang) },
    { key: 'date', label: t('reviews.table.date', lang) },
  ],
  rowActions: ({ lang }) => [
    { kind: 'approve', label: t('reviews.table.approve', lang) },
    { kind: 'reject', label: t('reviews.table.reject', lang) },
    { kind: 'delete', label: t('reviews.table.delete', lang) },
  ],
  formatRow: (item) => ({
    id: JSON.stringify({ kind: 'review', id: item.id, targetType: item.kind, targetId: item.targetId }),
    rating: '★'.repeat(item.rating),
    review: item.body || '—',
    target: item.kind,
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
      kind: 'vote', reviewId: vote.reviewId, userId: vote.userId, targetType: vote.kind,
    }),
    user: vote.userName,
    target: vote.kind,
    reviewId: vote.reviewId,
  }),
};
