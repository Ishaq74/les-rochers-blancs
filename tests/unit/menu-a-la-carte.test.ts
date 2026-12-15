import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getTranslation } from '@/core/i18n';

const component = readFileSync(
  resolve(process.cwd(), 'src/modules/restaurant/components/sections/MenuSection.astro'),
  'utf8',
);

function slice(from: string, to: string): string {
  const start = component.indexOf(from);
  expect(start, from).toBeGreaterThan(-1);
  const end = component.indexOf(to, start + from.length);
  expect(end, to).toBeGreaterThan(start);
  return component.slice(start, end);
}

/**
 * Évalue la vraie expression du composant pour un menu, avec ses libellés.
 * Cela vérifie le rendu effectif du slot « prix » et son repli sans prix.
 */
function renderPriceSlot(
  snippet: string,
  menu: Record<string, unknown>,
  labels: Record<string, string>,
): string {
  const expression = snippet.match(/\{menu\.price \? (.+?) : (\w+)\}/s);
  expect(expression, 'expression du prix').toBeTruthy();
  expect(expression![2]).toBe('aLaCarteLabel');
  const names = Object.keys(labels);
  const code = `return (menu.price ? ${expression![1]} : ${expression![2]});`;
  return new Function('menu', ...names, code)(menu, ...names.map((name) => labels[name])) as string;
}

const aLaCarteLabel = getTranslation('menuSection.aLaCarte', 'fr');

describe('Libellé « À la carte » des menus sans prix global', () => {
  it('est traduit dans les quatre catalogues', () => {
    expect(getTranslation('menuSection.aLaCarte', 'fr')).toBe('À la carte');
    expect(getTranslation('menuSection.aLaCarte', 'en')).toBe('À la carte');
    expect(getTranslation('menuSection.aLaCarte', 'ar')).toBe('حسب الطلب');
    expect(getTranslation('menuSection.aLaCarte', 'zh')).toBe('单点');
  });

  it('s’affiche dans la fiche du sélecteur pour un menu sans prix', () => {
    const card = slice('{/* Price', '{/* Date range */}');
    expect(card).toContain('aLaCarteLabel');
    // Le conteneur du prix reste rendu dans les deux cas (hauteur stable).
    expect(card).toContain('<div class:list={[');
    expect(card.indexOf('<div class:list={[')).toBeLessThan(card.indexOf('{menu.price ?'));

    expect(renderPriceSlot(card, { price: null }, { aLaCarteLabel })).toBe('À la carte');
    expect(renderPriceSlot(card, { price: 35 }, { aLaCarteLabel })).toBe('35€');
  });

  it('s’affiche dans les pastilles de l’en-tête à l’écran', () => {
    const pills = slice('{/* Price + date + status pills', '{/* Print button');
    expect(pills).toContain('aLaCarteLabel');
    expect(pills).toContain('menuPriceLabel');

    const labels = { menuPriceLabel: 'Menu à', personLabel: 'personne', aLaCarteLabel };
    expect(renderPriceSlot(pills, { price: null }, labels)).toBe('À la carte');
    expect(renderPriceSlot(pills, { price: 35 }, labels)).toBe('Menu à 35€ / personne');
  });

  it('s’affiche dans l’en-tête d’impression', () => {
    const header = slice('{/* ── Print-only branded header', '{/* ── Screen header');
    expect(header).toContain('aLaCarteLabel');

    const labels = { personLabel: 'personne', aLaCarteLabel };
    expect(renderPriceSlot(header, { price: null }, labels)).toBe('À la carte');
    expect(renderPriceSlot(header, { price: 35 }, labels)).toBe('35€ / personne');
  });

  it('est chargé depuis le catalogue menuSection', () => {
    expect(component).toContain(
      "contentLoaders.text('menuSection', 'aLaCarte', lang, 'menuSection.aLaCarte')",
    );
  });
});
