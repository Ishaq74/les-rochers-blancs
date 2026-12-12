// Une seule réaction par compte et par article : changer de type remplace la
// précédente. Ce contrat est partagé avec les modules services et voyages.
export const BLOG_REACTION_TYPES = ['LIKE', 'LOVE', 'FIRE', 'CLAP'] as const;
export type BlogReactionType = (typeof BLOG_REACTION_TYPES)[number];

export function isBlogReactionType(value: string): value is BlogReactionType {
  return (BLOG_REACTION_TYPES as readonly string[]).includes(value);
}
