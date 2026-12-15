import { describe, expect, it } from 'vitest';
import {
  LEGAL_TEMPLATE_KEYS,
  LEGAL_TEMPLATE_VARS,
  interpolateLegalText,
  legalTokenState,
  previewLegalText,
} from '@/modules/content/legal';

const settings = new Map([
  ['legal_siret', '123 456 789 00011'],
  ['legal_host_name', 'Hébergeur SARL'],
  ['brand_name', 'Les Rochers Blancs'],
  ['contact_email', 'contact@lesrochersblancs.fr'],
  ['legal_vat', '   '],
]);

describe('legal {{variable}} interpolation', () => {
  it('expose exactement les 11 clés légales, la marque et les 3 contacts', () => {
    expect(LEGAL_TEMPLATE_VARS).toHaveLength(15);
    expect(LEGAL_TEMPLATE_KEYS).toEqual([
      'legal_company_form',
      'legal_siret',
      'legal_vat',
      'legal_rcs',
      'legal_publishing_director',
      'legal_host_name',
      'legal_host_address',
      'legal_host_phone',
      'legal_host_website',
      'legal_photo_credits',
      'legal_mediator',
      'brand_name',
      'contact_address',
      'contact_phone',
      'contact_email',
    ]);
    expect(LEGAL_TEMPLATE_VARS.every((item) => LEGAL_TEMPLATE_KEYS.includes(item.key))).toBe(true);
  });

  it('remplace les jetons connus par leur valeur de réglage', () => {
    expect(
      interpolateLegalText('SIRET : {{legal_siret}}\nHôte : {{ legal_host_name }}', settings),
    ).toBe('SIRET : 123 456 789 00011\nHôte : Hébergeur SARL');
    expect(interpolateLegalText('{{brand_name}} — {{contact_email}}', settings)).toBe(
      'Les Rochers Blancs — contact@lesrochersblancs.fr',
    );
  });

  it('remplace une variable manquante ou vide par une chaîne vide', () => {
    expect(interpolateLegalText('Avant {{legal_rcs}} après', settings)).toBe('Avant  après');
    expect(interpolateLegalText('TVA : {{legal_vat}}.', settings)).toBe('TVA : .');
    expect(interpolateLegalText('{{inconnu}}', settings)).toBe('');
    expect(interpolateLegalText('{{}}', settings)).toBe('');
  });

  it('laisse les jetons malformés intacts et ne touche pas au texte sans jeton', () => {
    expect(interpolateLegalText('{{legal_siret', settings)).toBe('{{legal_siret');
    expect(interpolateLegalText('legal_siret}}', settings)).toBe('legal_siret}}');
    expect(interpolateLegalText('Bonjour {name}', settings)).toBe('Bonjour {name}');
    expect(interpolateLegalText('', settings)).toBe('');
  });

  it('ne mute ni le texte ni la carte des réglages', () => {
    const text = '{{legal_siret}}';
    const input = new Map(settings);
    expect(interpolateLegalText(text, input)).toBe('123 456 789 00011');
    expect(text).toBe('{{legal_siret}}');
    expect(input).toEqual(settings);
  });

  it('décrit l’état de chaque jeton pour l’aperçu admin', () => {
    expect(legalTokenState('legal_siret', settings)).toBe('valid');
    expect(legalTokenState('legal_vat', settings)).toBe('empty');
    expect(legalTokenState('inconnu', settings)).toBe('unknown');

    const segments = previewLegalText('A {{legal_siret}} B {{inconnu}} C {{legal_vat}} D {{x', settings);
    expect(segments.filter((segment) => segment.kind === 'token').map((segment) => segment.state)).toEqual([
      'valid',
      'unknown',
      'empty',
      'malformed',
    ]);
    expect(segments.find((segment) => segment.key === 'legal_siret')?.value).toBe('123 456 789 00011');
    expect(segments.find((segment) => segment.kind === 'text' && segment.raw === 'A ')).toBeDefined();
  });

  it('ne fabrique pas de jeton pour un texte sans accolades', () => {
    expect(previewLegalText('Texte simple', settings)).toEqual([{ kind: 'text', raw: 'Texte simple' }]);
    expect(previewLegalText('', settings)).toEqual([]);
  });
});
