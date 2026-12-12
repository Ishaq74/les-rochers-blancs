// Le contrat des réactions vit dans src/core : le blog ne fait que le réutiliser.
export { REACTION_TYPES as BLOG_REACTION_TYPES, type ReactionType as BlogReactionType } from '@/core/engagement';

/** Forme publique d'un Post partagée par les cartes, listes et pages. */
export interface BlogPostListItem {
  id?: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  content?: string | null;
  publishedAt?: Date | string | null;
  imageUrl?: string | null;
  viewsCount?: number | null;
  categories?: Array<{ slug: string; name: string }>;
  commentsCount?: number;
}
