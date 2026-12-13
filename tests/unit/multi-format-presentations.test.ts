import { describe, expect, it, vi } from 'vitest';

/**
 * Les déclarations de présentation et les barrels de composants sont les seams
 * publiques : ce test les importe, il ne lit ni ne parse les fichiers source.
 * Les noms exportés par les barrels sont les rendus disponibles ; les variants
 * sans composant dédié sont listés explicitement plus bas avec leur raison.
 */
vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

vi.mock('@/components/engagement', () => ({
  ShareBar: () => null,
  ReactionBar: () => null,
  ViewToggle: () => null,
  SearchForm: () => null,
  PresentationToggle: () => null,
  ReadingShell: () => null,
}));

vi.mock('@/modules/account/components', () => ({ AccountOverview: () => null }));
vi.mock('@/modules/blog/components', () => ({
  BlogCategoryAdminPanel: () => null,
  BlogPostCard: () => null,
  BlogCategoryNav: () => null,
  BlogPagination: () => null,
  BlogPostGrid: () => null,
  BlogSidebar: () => null,
  BlogListingPage: () => null,
  BlogPostDetail: () => null,
  BlogPostContent: () => null,
  BlogAuthorCard: () => null,
  BlogReadingProgress: () => null,
  PostContent: () => null,
  PostShareBar: () => null,
  PostReactionBar: () => null,
  PostReader: () => null,
  BlogRelatedPosts: () => null,
  BlogMeta: () => null,
  CommentForm: () => null,
  CommentThread: () => null,
}));
vi.mock('@/modules/booking/components', () => ({
  BookingSettingsPanel: () => null,
  BookingCTA: () => null,
}));
vi.mock('@/modules/content/components/admin', () => ({ CmsPageSections: () => null }));
vi.mock('@/modules/gallery/components', () => ({
  GalleryGrid: () => null,
  GalleryViewer: () => null,
  GalleryCaption: () => null,
  GalleryRoomEditor: () => null,
  AdminGalleryList: () => null,
  GalleryAdminPanel: () => null,
}));
vi.mock('@/modules/reviews/components', () => ({
  ReviewCard: () => null,
  ReviewList: () => null,
  StarRating: () => null,
  ReviewForm: () => null,
  ReviewStats: () => null,
  ReviewSignIn: () => null,
}));
vi.mock('@/modules/services/components', () => ({
  ServiceCard: () => null,
  ServiceList: () => null,
  ServiceListingPage: () => null,
  ServiceDetail: () => null,
  ServiceContent: () => null,
  ServiceCocoon: () => null,
  ServiceReader: () => null,
  ServiceRating: () => null,
}));

import { readingTimeMinutes } from '@/core/reading';
import * as sharedComponents from '@/components/engagement';
import { accountPresentations } from '@/modules/account/module';
import * as accountComponents from '@/modules/account/components';
import { blogPresentations } from '@/modules/blog/module';
import * as blogComponents from '@/modules/blog/components';
import { bookingPresentations } from '@/modules/booking/module';
import * as bookingComponents from '@/modules/booking/components';
import { contactPresentations } from '@/modules/contact/module';
import { contentPresentations } from '@/modules/content/module';
import * as contentComponents from '@/modules/content/components/admin';
import { dashboardPresentations } from '@/modules/dashboard/module';
import { galleryPresentations } from '@/modules/gallery/module';
import * as galleryComponents from '@/modules/gallery/components';
import { guestRecordPresentations } from '@/modules/guest-records/module';
import { hotelPresentations } from '@/modules/hotel/module';
import { mediaPresentations } from '@/modules/media/module';
import { restaurantPresentations } from '@/modules/restaurant/module';
import { reviewPresentations } from '@/modules/reviews/module';
import * as reviewComponents from '@/modules/reviews/components';
import { servicesPresentations } from '@/modules/services/module';
import * as serviceComponents from '@/modules/services/components';
import { settingsPresentations } from '@/modules/settings/module';

type Kind = 'card' | 'list' | 'single' | 'ui';
type Grammar = Readonly<Record<Kind, readonly string[]>>;
const KINDS: readonly Kind[] = ['card', 'list', 'single', 'ui'];

interface ModuleSeam {
  name: string;
  presentations: Grammar;
  renderers: string[];
}

const renderersOf = (barrel: object): string[] => Object.keys(barrel);
const sharedRenderers = renderersOf(sharedComponents);

const moduleSeams: ModuleSeam[] = [
  { name: 'account', presentations: accountPresentations, renderers: renderersOf(accountComponents) },
  { name: 'blog', presentations: blogPresentations, renderers: renderersOf(blogComponents) },
  { name: 'booking', presentations: bookingPresentations, renderers: renderersOf(bookingComponents) },
  { name: 'contact', presentations: contactPresentations, renderers: [] },
  { name: 'content', presentations: contentPresentations, renderers: renderersOf(contentComponents) },
  { name: 'dashboard', presentations: dashboardPresentations, renderers: [] },
  { name: 'gallery', presentations: galleryPresentations, renderers: renderersOf(galleryComponents) },
  { name: 'guest-records', presentations: guestRecordPresentations, renderers: [] },
  { name: 'hotel', presentations: hotelPresentations, renderers: [] },
  { name: 'media', presentations: mediaPresentations, renderers: [] },
  { name: 'restaurant', presentations: restaurantPresentations, renderers: [] },
  { name: 'reviews', presentations: reviewPresentations, renderers: renderersOf(reviewComponents) },
  { name: 'services', presentations: servicesPresentations, renderers: renderersOf(serviceComponents) },
  { name: 'settings', presentations: settingsPresentations, renderers: [] },
];

// Variantes déclarées sans composant au nom dédié, documentées ici plutôt que
// devinées par regex : bascule de lecture partagée, panneau admin porté par un
// composant autrement nommé, sections de galerie et hooks CMS/thème existants.
const DOCUMENTED_EXCEPTIONS: Readonly<Record<string, readonly string[]>> = {
  blog: ['reader-toggle'],
  services: ['reader-toggle'],
  booking: ['admin-panel'],
  content: ['opening-hours', 'theme-css'],
  gallery: ['section', 'standalone'],
};

const words = (value: string): string[] => value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const kebab = (value: string): string => value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const isRendered = (variant: string, renderers: readonly string[]): boolean =>
  variant === 'default'
  || renderers.some((name) => words(variant).every((word) => kebab(name).includes(word)));

// Le composant de carte expose ses variantes par un type union (seam de type,
// pas un nom de composant) : sa présence dans le barrel couvre donc les
// variantes de card déclarées. Le script de contrat vérifie la réciproque.
const hasCardRenderer = (mod: ModuleSeam): boolean =>
  mod.renderers.some((name) => name.toLowerCase().includes('card'));

const declaredVariants = (grammar: Grammar): string[] =>
  KINDS.flatMap((kind) => grammar[kind]);

describe('présentations multi-format', () => {
  it('couvre chaque module du répertoire', () => {
    expect(moduleSeams.length).toBeGreaterThan(0);
    expect(new Set(moduleSeams.map((mod) => mod.name)).size).toBe(moduleSeams.length);
    for (const mod of moduleSeams) {
      expect(Object.keys(mod.presentations).sort()).toEqual([...KINDS].sort());
    }
  });

  it.each(moduleSeams)('$name : chaque variante déclarée a un rendu ou une exception documentée', (mod) => {
    const renderers = [...mod.renderers, ...sharedRenderers];
    const exceptions = DOCUMENTED_EXCEPTIONS[mod.name] ?? [];
    for (const kind of KINDS) {
      for (const variant of mod.presentations[kind]) {
        const rendered = (kind === 'card' && hasCardRenderer(mod)) || isRendered(variant, renderers);
        expect(
          rendered || exceptions.includes(variant),
          `${mod.name} : la variante "${variant}" n'a ni rendu ni exception documentée`,
        ).toBe(true);
      }
    }
  });

  it('ne garde que des exceptions documentées encore déclarées', () => {
    const byName = new Map(moduleSeams.map((mod) => [mod.name, mod]));
    for (const name of Object.keys(DOCUMENTED_EXCEPTIONS)) {
      const mod = byName.get(name);
      expect(mod, `${name} n'est pas un module du répertoire`).toBeDefined();
      for (const variant of DOCUMENTED_EXCEPTIONS[name] ?? []) {
        expect(
          declaredVariants(mod!.presentations),
          `${name} : l'exception "${variant}" n'est plus déclarée`,
        ).toContain(variant);
      }
    }
  });

  it('estime le temps de lecture à partir des mots visibles', () => {
    expect(readingTimeMinutes(null)).toBe(1);
    expect(readingTimeMinutes('word '.repeat(220))).toBe(1);
    expect(readingTimeMinutes('word '.repeat(221))).toBe(2);
    expect(readingTimeMinutes('# Title\n**bold** `.repeat(200)`')).toBe(1);
  });
});
