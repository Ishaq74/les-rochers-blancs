import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const locales = ['fr', 'en', 'ar', 'zh'] as const;
const localesDir = path.resolve(process.cwd(), 'src/i18n/locales');
type Catalogue = Record<string, Record<string, unknown>>;

const catalogues = Object.fromEntries(
  locales.map((locale) => [
    locale,
    JSON.parse(fs.readFileSync(path.join(localesDir, `${locale}.json`), 'utf8')) as Catalogue,
  ]),
) as Record<(typeof locales)[number], Catalogue>;

const editorSource = fs.readFileSync(
  path.resolve(process.cwd(), 'src/modules/content/components/admin/LegalPageEditor.astro'),
  'utf8',
);

function legalAnswer(locale: (typeof locales)[number], sectionIndex: number, itemIndex: number): string {
  const sections = catalogues[locale].legal.sections as Array<{
    items: Array<{ answer: string }>;
  }>;
  return sections[sectionIndex].items[itemIndex].answer;
}

function leafKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    leafKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('i18n légale', () => {
  it('a les mêmes clés legal et contentManager.legalEditor dans les quatre langues', () => {
    const reference = catalogues.fr;
    for (const locale of locales) {
      expect(leafKeys(catalogues[locale].legal).sort()).toEqual(leafKeys(reference.legal).sort());
      expect(leafKeys(catalogues[locale].contentManager.legalEditor).sort()).toEqual(
        leafKeys(reference.contentManager.legalEditor).sort(),
      );
    }
  });

  it('contient tous les libellés d’autocomplétion et d’aperçu utilisés par l’éditeur', () => {
    const used = [...editorSource.matchAll(/contentManager\.legalEditor\.(\w+)/g)].map((match) => match[1]);
    expect(used.length).toBeGreaterThan(10);
    const labels = catalogues.fr.contentManager.legalEditor as Record<string, string>;
    for (const key of used) {
      expect(labels[key]).toBeDefined();
      for (const locale of locales) {
        const catalogue = catalogues[locale].contentManager.legalEditor as Record<string, string>;
        expect(catalogue[key]).toBeDefined();
      }
    }
    for (const state of ['previewValid', 'previewUnknown', 'previewEmpty', 'previewMalformed', 'previewNoTokens']) {
      expect(labels[state]).toBeTruthy();
    }
  });

  it('garde un eyebrow et un heading traduits dans chaque catalogue', () => {
    const reference = catalogues.fr.legal as { eyebrow: string; heading: string };
    for (const locale of locales) {
      const legal = catalogues[locale].legal as { eyebrow: string; heading: string };
      expect(legal.eyebrow).toBeTruthy();
      expect(legal.heading).toBeTruthy();
      if (locale === 'fr') {
        expect(legal.eyebrow).toBe(reference.eyebrow);
      } else {
        expect(legal.eyebrow).not.toBe(reference.eyebrow);
      }
    }
  });

  it('décrit honnêtement les traitements possibles par les services tiers', () => {
    for (const locale of locales) {
      const answer = legalAnswer(locale, 1, 5);
      expect(answer).toContain('Google');
      expect(answer).not.toMatch(
        /Aucun transfert hors|No transfers outside|لا يتم إجراء أي نقل خارج|不会将数据转移到欧盟以外/,
      );
    }
  });

  it('utilise le médiateur configuré dans les quatre langues', () => {
    for (const locale of locales) {
      expect(legalAnswer(locale, 2, 7)).toContain('{{legal_mediator}}');
    }
  });
});
