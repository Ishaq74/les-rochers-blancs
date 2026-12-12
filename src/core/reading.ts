/** Estimation simple et déterministe du temps de lecture d'un contenu Markdown. */
const WORDS_PER_MINUTE = 220;

export function readingTimeMinutes(content: string | null | undefined): number {
  if (!content) return 1;
  const plain = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>~[\]()!-]/g, ' ');
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
