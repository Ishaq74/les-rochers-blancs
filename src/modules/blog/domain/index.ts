/**
 * La définition canonique est [`REACTION_TYPES`](../../../core/engagement/index.ts) :
 * elle possède les types autorisés et la règle d'une réaction par cible.
 * Ces alias conservent la seam publique du blog sans dupliquer ce contrat.
 */
export { REACTION_TYPES as BLOG_REACTION_TYPES, type ReactionType as BlogReactionType } from '@/core/engagement';

/** Forme publique d'un Post partagée par les cartes, listes et pages. */
export interface BlogPostListItem {
  id?: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  content?: string | null;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
  imageUrl?: string | null;
  viewsCount?: number | null;
  categories?: Array<{ slug: string; name: string }>;
  commentsCount?: number;
  /** Auteur public, joint par `authorId` dans le loader. */
  author?: { id: string; name: string; image?: string | null } | null;
  /** Moyenne des avis approuvés, sur 5. */
  rating?: number | null;
  /** Nombre d'avis approuvés. */
  reviewCount?: number;
}

export interface BlogHeading {
  depth: 2 | 3 | 4;
  text: string;
  slug: string;
}

/** Extrait lisible à partir d'un contenu Markdown ou d'un court texte. */
export function blogExcerpt(content: string | null | undefined, max = 160): string {
  const plain = (content ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#*_`>~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut}…`;
}

/** Titre affichable : repli lisible sur le slug quand la traduction est vide. */
export function blogDisplayTitle(title: string | null | undefined, slug: string, fallback: string): string {
  if (title?.trim()) return title;
  const fromSlug = slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  return fromSlug || fallback;
}

/**
 * Injecte des identifiants sur les titres rendus et renvoie le sommaire.
 * Les slugs sont unicode-safe (ar/zh) et dédupliqués.
 */
export function blogHeadingsFromHtml(html: string): { html: string; headings: BlogHeading[] } {
  const headings: BlogHeading[] = [];
  const seen = new Map<string, number>();

  const slugify = (text: string): string => {
    const base = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-');
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    return occurrence === 0 ? base || 'section' : `${base}-${occurrence}`;
  };

  const output = html.replace(
    /<h([234])((?:\s+[^>]*)?)>([\s\S]*?)<\/h\1>/gi,
    (match, level: string, attrs: string, inner: string) => {
      const text = inner
        .replace(/<[^>]*>/g, '')
        .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, decimal: string) => String.fromCodePoint(Number(decimal)))
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .trim();
      if (!text) return match;
      const slug = slugify(text);
      headings.push({ depth: Number(level) as BlogHeading['depth'], text, slug });
      if (/\sid=/.test(attrs)) return match;
      return `<h${level}${attrs} id="${slug}">${inner}</h${level}>`;
    },
  );

  return { html: output, headings };
}
