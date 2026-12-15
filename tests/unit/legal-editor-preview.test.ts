import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LEGAL_TEMPLATE_VARS,
  previewLegalText,
} from '@/modules/content/legal';

const root = path.resolve(process.cwd(), 'src');
const editorSource = fs.readFileSync(
  path.join(root, 'modules/content/components/admin/LegalPageEditor.astro'),
  'utf8',
);
const adminPageSource = fs.readFileSync(
  path.join(root, 'pages/admin/cms/[slug].astro'),
  'utf8',
);

describe('éditeur légal : aperçu et autocomplétion', () => {
  it('reçoit la liste de variables calculée depuis les réglages du site', () => {
    expect(adminPageSource).toContain("import { LEGAL_TEMPLATE_VARS } from '@/modules/content/legal'");
    expect(adminPageSource).toContain('contentLoaders.site()');
    expect(adminPageSource).toContain('LEGAL_TEMPLATE_VARS.map(');
    expect(adminPageSource).toContain('variables={legalVariables}');
    expect(editorSource).toContain('variables?: ReadonlyArray<LegalVariable>');
    expect(editorSource).toContain('initialContent, variables = [] }');
  });

  it('rend une barre d’aperçu sous chacun des quatre champs', () => {
    for (const field of ['title', 'intro', 'question', 'answer']) {
      expect(editorSource).toContain(`data-preview-for="${field}"`);
    }
    expect(editorSource).toContain('legal-var-preview-content');
    expect(editorSource).toContain('previewLegalText(input.value, settingsMap)');
    expect(editorSource).toContain("pill.setAttribute('data-preview-state'");
  });

  it('ouvre l’autocomplétion au caret et insère sans écrire la valeur résolue', () => {
    expect(editorSource).toContain('id="legal-var-autocomplete"');
    expect(editorSource).toContain("import { previewLegalText } from '../../legal/template-vars'");
    expect(editorSource).toContain("before.lastIndexOf('{{')");
    expect(editorSource).toContain('function updateAutocomplete(');
    expect(editorSource).toContain('function chooseVariable(');
    expect(editorSource).toContain('input.dispatchEvent(new Event(\'input\', { bubbles: true }))');
    // L'aperçu est le seul endroit où les réglages sont résolus ; `save()`
    // sérialise uniquement les valeurs brutes de state.
    expect(editorSource).toContain('content: serializeItems(normalizeItems(value.items))');
    expect(editorSource).not.toContain('interpolateLegalText(value.');
  });

  it('colorie l’aperçu selon l’état du jeton', () => {
    const settings = new Map(LEGAL_TEMPLATE_VARS.map((item) => [item.key, item.group === 'legal' ? '' : 'Rochers']));
    const segments = previewLegalText('{{brand_name}} {{legal_siret}} {{inconnu}} {{', settings);
    const states = segments.filter((segment) => segment.kind === 'token').map((segment) => segment.state);
    expect(states).toEqual(['valid', 'empty', 'unknown', 'malformed']);
    expect(editorSource).toContain("segment.state === 'valid'");
    expect(editorSource).toContain('border-error/40');
  });
});
