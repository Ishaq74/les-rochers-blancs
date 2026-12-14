import { describe, expect, it } from 'vitest';
import { createLegalLoaders, legalFallbackView } from '@/modules/content/legal';

const cmsRows = (entries: Record<string, string>) => new Map(Object.entries(entries));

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
    const fallback = legalFallbackView('fr');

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
      expect(view).toEqual(legalFallbackView('fr'));
      expect(view.sections[0].title).toBe('Mentions légales');
      expect(view.sections[0].items[0].question).toBe('Éditeur du site');
      expect(view.sections[0].items[0].answer).toContain('\n');
    }
  });

  it('rejette un JSON malformé ou une structure invalide champ par champ', async () => {
    const fallback = legalFallbackView('fr');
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
      legalFallbackView('fr').sections[2].title,
    );
  });
});
