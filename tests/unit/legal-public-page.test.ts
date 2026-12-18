import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(resolve(process.cwd(), 'src/pages/[lang]/legal/index.astro'), 'utf8');

describe('legal public identity', () => {
  it("n'affiche pas de chaîne d'identité fictive", () => {
    expect(page).not.toContain('A definir');
    expect(page).not.toContain('+33 4 50 XX XX XX');
  });

  it('omet chaque coordonnée absente au lieu de rendre une valeur vide', () => {
    for (const field of [
      'companyForm',
      'siret',
      'vat',
      'rcs',
      'publishingDirector',
      'address',
      'phone',
      'email',
    ]) {
      expect(page).toContain(`{legalIdentity.${field} && (`);
    }
  });

  it('journalise les réglages manquants côté serveur', () => {
    expect(page).toContain('console.warn');
    expect(page).toContain('Missing site setting');
  });
});
