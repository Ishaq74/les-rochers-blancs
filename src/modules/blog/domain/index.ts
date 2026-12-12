// Le contrat des réactions vit dans src/core : le blog ne fait que le réutiliser.
export {
  REACTION_TYPES as BLOG_REACTION_TYPES,
  isReactionType as isBlogReactionType,
  type ReactionType as BlogReactionType,
} from '@/core/engagement';
