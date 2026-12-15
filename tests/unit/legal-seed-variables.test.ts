import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import legalCmsRows from '@/database/data/0i-legal-cms.data';
import siteSettingRows from '@/database/data/02-site-settings.data';
import { LEGAL_TEMPLATE_KEYS, LEGAL_TEMPLATE_VARS } from '@/modules/content/legal';

const locales = ['fr', 'en', 'ar', 'zh'] as const;
const localesDir = path.resolve(process.cwd(), 'src/i18n/locales');
const TOKEN = /\{\{\s*([^{}\n]*?)\s*\}\}/g;
const PLACEHOLDER = /\[(?:À compléter|To be completed|يُستكمل لاحقاً|待补充|Nom de l'hébergeur|Host name|اسم المستضيف|托管商名称)\]/;

function tokensIn(text: string): string[] {
  return [...text.matchAll(TOKEN)].map((match) => (match[1] ?? '').trim());
}

describe('seed légal et variables', () => {
  it('ne contient plus de placeholder entre crochets', () => {
    const seedSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/database/data/0i-legal-cms.data.ts'),
      'utf8',
    );
    expect(PLACEHOLDER.test(seedSource)).toBe(false);

    for (const locale of locales) {
      const catalogue = JSON.parse(
        fs.readFileSync(path.join(localesDir, `${locale}.json`), 'utf8'),
      ) as { legal: { sections: unknown } };
      const sections = JSON.stringify(catalogue.legal.sections);
      expect(PLACEHOLDER.test(sections)).toBe(false);
    }
  });

  it('n’utilise que des jetons déclarés dans le CMS et les catalogues', () => {
    for (const row of legalCmsRows) {
      const values = row.fieldKey === 'items'
        ? (JSON.parse(row.content) as Array<{ question: string; answer: string }>).flatMap(
            (item) => [item.question, item.answer],
          )
        : [row.content];
      for (const value of values) {
        for (const key of tokensIn(value)) {
          expect(LEGAL_TEMPLATE_KEYS).toContain(key);
        }
      }
    }

    for (const locale of locales) {
      const catalogue = JSON.parse(
        fs.readFileSync(path.join(localesDir, `${locale}.json`), 'utf8'),
      ) as { legal: { sections: unknown } };
      for (const key of tokensIn(JSON.stringify(catalogue.legal.sections))) {
        expect(LEGAL_TEMPLATE_KEYS).toContain(key);
      }
    }
  });

  it('couvre les 11 clés légales dans le seed et les clés communes dans chaque catalogue', () => {
    const legalKeys = LEGAL_TEMPLATE_VARS.filter((item) => item.group === 'legal').map((item) => item.key);
    // Les catalogues ar/zh n'ont pas de paragraphe « médiateur » : aucun
    // placeholder n'y était present à remplacer.
    const commonKeys = legalKeys.filter((key) => key !== 'legal_mediator');
    const seedText = legalCmsRows.map((row) => row.content).join('\n');
    for (const key of legalKeys) {
      expect(tokensIn(seedText)).toContain(key);
    }
    for (const locale of locales) {
      const catalogue = JSON.parse(
        fs.readFileSync(path.join(localesDir, `${locale}.json`), 'utf8'),
      ) as { legal: { sections: unknown } };
      const tokens = tokensIn(JSON.stringify(catalogue.legal.sections));
      for (const key of commonKeys) {
        expect(tokens).toContain(key);
      }
    }
  });

  it('crée les 11 réglages légaux vides, plus marque et contact', () => {
    const byKey = new Map<string, (typeof siteSettingRows)[number]>(
      siteSettingRows.map((row) => [row.settingKey, row]),
    );
    for (const variable of LEGAL_TEMPLATE_VARS) {
      expect(byKey.has(variable.key)).toBe(true);
    }
    for (const key of LEGAL_TEMPLATE_VARS.filter((item) => item.group === 'legal').map((item) => item.key)) {
      expect(byKey.get(key)?.settingValue).toBe('');
      expect(byKey.get(key)?.category).toBe('legal');
    }
  });
});
