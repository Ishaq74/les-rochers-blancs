import { describe, expect, it, vi } from 'vitest';
import {
  buildLegalSections,
  createLegalLoaders,
  interpolateLegalText,
  legalFallbackView,
  type LegalSectionsView,
} from '@/modules/content/legal';

const cmsRows = (entries: Record<string, string>) => new Map(Object.entries(entries));

/** Vue i18n attendue après résolution des jetons, sans passer par le loader. */
function resolvedFallback(
  locale: 'fr' | 'ar',
  settings: ReadonlyMap<string, string> = new Map(),
): LegalSectionsView {
  const fallback = legalFallbackView(locale);
  return {
    eyebrow: fallback.eyebrow,
    heading: fallback.heading,
    sections: fallback.sections.map((section) => ({
      ...section,
      title: interpolateLegalText(section.title, settings),
      ...(section.intro ? { intro: interpolateLegalText(section.intro, settings) } : {}),
      items: section.items.map((item) => ({
        question: interpolateLegalText(item.question, settings),
        answer: interpolateLegalText(item.answer, settings),
      })),
    })),
  };
}

describe('legalSections loader', () => {
  it('applique les champs CMS par-dessus la section i18n correspondante', async () => {
    const items = JSON.stringify([{ question: 'Question éditée', answer: 'Ligne 1\nLigne 2' }]);
    const loaders = createLegalLoaders(async () =>
      cmsRows({
        'legal_mentions.fr.title': 'Mentions éditées',
        'legal_mentions.fr.intro': 'Intro éditée',
        'legal_mentions.fr.items': items,
      }),
    );

    const view = await loaders.legalSections('fr');
    const fallback = resolvedFallback('fr');

    expect(view.eyebrow).toBe(fallback.eyebrow);
    expect(view.heading).toBe(fallback.heading);
    expect(view.sections).toHaveLength(fallback.sections.length);
    expect(view.sections[0]).toEqual({
      id: fallback.sections[0].id,
      title: 'Mentions éditées',
      intro: 'Intro éditée',
      items: [{ question: 'Question éditée', answer: 'Ligne 1\nLigne 2' }],
    });
    expect(view.sections[1]).toEqual(fallback.sections[1]);
    expect(view.sections[2]).toEqual(fallback.sections[2]);
  });

  it('retombe sur i18n quand le CMS est vide ou illisible', async () => {
    for (const getCms of [
      async () => cmsRows({}),
      async () => {
        throw new Error('CMS indisponible');
      },
    ]) {
      const view = await createLegalLoaders(getCms).legalSections('fr');
      expect(view).toEqual(resolvedFallback('fr'));
      expect(view.sections[0].title).toBe('Mentions légales');
      expect(view.sections[0].items[0].question).toBe('Éditeur du site');
      expect(view.sections[0].items[0].answer).toContain('\n');
    }
  });

  it('rejette un JSON malformé ou une structure invalide champ par champ', async () => {
    const fallback = resolvedFallback('fr');
    for (const raw of ['{pas du json', '[]', '[{"question":42,"answer":"x"}]', '{"question":"x"}']) {
      const loaders = createLegalLoaders(async () =>
        cmsRows({
          'legal_privacy.fr.title': '   ',
          'legal_privacy.fr.items': raw,
        }),
      );
      const view = await loaders.legalSections('fr');
      expect(view.sections[1].title).toBe(fallback.sections[1].title);
      expect(view.sections[1].items).toEqual(fallback.sections[1].items);
    }
  });

  it('lit la locale demandée dans les clés CMS', async () => {
    const loaders = createLegalLoaders(async () =>
      cmsRows({ 'legal_cgv.ar.title': 'الشروط المعدلة' }),
    );
    const view = await loaders.legalSections('ar');
    expect(view.sections[2].title).toBe('الشروط المعدلة');
    expect((await loaders.legalSections('fr')).sections[2].title).toBe(
      resolvedFallback('fr').sections[2].title,
    );
  });

  it('résout les jetons dans title, intro, question et answer au seam du loader', async () => {
    const settings = cmsRows({
      legal_siret: '123 456 789 00011',
      brand_name: 'Les Rochers Blancs',
      contact_email: 'bonjour@example.test',
    });
    const items = JSON.stringify([
      {
        question: 'Contact de {{brand_name}}',
        answer: 'SIRET : {{legal_siret}}\nEmail : {{contact_email}}',
      },
    ]);
    const loaders = createLegalLoaders(
      async () =>
        cmsRows({
          'legal_mentions.fr.title': 'Mentions de {{brand_name}}',
          'legal_mentions.fr.intro': 'SIRET : {{legal_siret}}',
          'legal_mentions.fr.items': items,
        }),
      async () => settings,
    );

    const view = await loaders.legalSections('fr');
    expect(view.sections[0]).toMatchObject({
      title: 'Mentions de Les Rochers Blancs',
      intro: 'SIRET : 123 456 789 00011',
      items: [{
        question: 'Contact de Les Rochers Blancs',
        answer: 'SIRET : 123 456 789 00011\nEmail : bonjour@example.test',
      }],
    });
  });

  it('interpole aussi le repli i18n et vide les jetons sans réglage', async () => {
    const settings = cmsRows({
      legal_mediator: 'M. Dupont',
      legal_siret: '123 456 789 00011',
    });
    const withSite = createLegalLoaders(async () => cmsRows({}), async () => settings);
    const view = await withSite.legalSections('fr');
    expect(view).toEqual(resolvedFallback('fr', settings));
    expect(view.sections[2].items.at(-1)?.answer).toContain('M. Dupont');
    expect(view.sections[0].items[0].answer).toContain('SIRET : ');
    expect(view.sections[0].items[0].answer).not.toContain('{{');

    const withoutSite = await createLegalLoaders(async () => cmsRows({})).legalSections('fr');
    expect(withoutSite.sections[0].items[0].answer).not.toContain('{{legal_siret}}');

    const direct = buildLegalSections(
      cmsRows({ 'legal_mentions.fr.intro': '{{legal_siret}} / {{inconnu}}' }),
      'fr',
      settings,
    );
    expect(direct.sections[0].intro).toBe('123 456 789 00011 / ');
  });

  it('journalise un accès aux réglages en échec sans divulguer son erreur', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const loaders = createLegalLoaders(async () => cmsRows({}), async () => {
        throw new Error('postgres://utilisateur:mot-de-passe-secret@localhost/db');
      });
      const view = await loaders.legalSections('fr');
      expect(view).toEqual(resolvedFallback('fr'));
      expect(warn).toHaveBeenCalledTimes(1);
      const logs = warn.mock.calls.flat().join('\n');
      expect(logs).toContain('Site settings unavailable');
      expect(logs).not.toContain('mot-de-passe-secret');
      expect(logs).not.toContain('postgres://');
    } finally {
      warn.mockRestore();
    }
  });
});
