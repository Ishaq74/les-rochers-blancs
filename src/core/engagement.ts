// Contrat partagé par les modules qui exposent des réactions.
// Un visiteur a au plus une réaction par cible ; changer de type remplace
// la précédente.
export const REACTION_TYPES = ['LIKE', 'LOVE', 'FIRE', 'CLAP'] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export const REACTION_ICONS: Record<ReactionType, string> = {
  LIKE: 'mdi:thumb-up',
  LOVE: 'mdi:heart',
  FIRE: 'mdi:fire',
  CLAP: 'mdi:hand-clap',
};

export function isReactionType(value: string): value is ReactionType {
  return (REACTION_TYPES as readonly string[]).includes(value);
}
