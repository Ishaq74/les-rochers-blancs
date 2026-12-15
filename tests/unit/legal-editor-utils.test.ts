import { describe, expect, it } from 'vitest';

import {
  LEGAL_SECTION_KEYS,
  isQaItem,
  normalizeItems,
  parseItems,
  serializeItems,
} from '@/modules/content/components/admin/legal-editor-utils';

describe('legal editor JSON helpers', () => {
  it('couvre les quatre onglets, cookies inclus', () => {
    expect(LEGAL_SECTION_KEYS).toEqual([
      'legal_mentions',
      'legal_privacy',
      'legal_cgv',
      'legal_cookies',
    ]);
  });

  it('parse les questions/réponses enregistrées', () => {
    const result = parseItems('[{"question":"Qui sommes-nous ?","answer":"Hôtel à 1700 m"}]');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items).toEqual([{ question: 'Qui sommes-nous ?', answer: 'Hôtel à 1700 m' }]);
    }
  });

  it('accepte une liste vide et une valeur absente', () => {
    expect(parseItems('[]')).toEqual({ ok: true, items: [] });
    expect(parseItems('')).toEqual({ ok: true, items: [] });
    expect(parseItems(null)).toEqual({ ok: true, items: [] });
  });

  it('rejette un JSON invalide avant toute sauvegarde', () => {
    expect(parseItems('[{oops')).toEqual({ ok: false, reason: 'invalid-json' });
  });

  it('rejette un JSON valide mais de mauvaise forme', () => {
    expect(parseItems('{"question":"Q","answer":"R"}')).toEqual({
      ok: false,
      reason: 'invalid-shape',
    });
    expect(parseItems('[{"question":"Q"}]')).toEqual({ ok: false, reason: 'invalid-shape' });
    expect(parseItems('[{"question":1,"answer":"R"}]')).toEqual({
      ok: false,
      reason: 'invalid-shape',
    });
  });

  it('nettoie les paires vides et les espaces superflus', () => {
    expect(normalizeItems([
      { question: '  Q ?  ', answer: '  R  ' },
      { question: '', answer: '' },
      { question: '  ', answer: 'Réponse' },
    ])).toEqual([
      { question: 'Q ?', answer: 'R' },
      { question: '', answer: 'Réponse' },
    ]);
  });

  it('sérialise sans perdre les caractères unicode', () => {
    const items = [
      { question: 'Quelles langues ?', answer: 'العربية, 中文, français' },
      { question: 'Guillemets " et apostrophe \'', answer: 'Ligne 1\nLigne 2' },
    ];
    const json = serializeItems(items);
    expect(JSON.parse(json)).toEqual(items);
    expect(parseItems(json)).toEqual({ ok: true, items });
  });

  it('refuse de sérialiser une entrée invalide', () => {
    expect(() => serializeItems([{ question: 'Q' } as never])).toThrow('invalid-shape');
    expect(isQaItem({ question: 'Q', answer: 'R' })).toBe(true);
    expect(isQaItem(['Q', 'R'])).toBe(false);
  });
});
