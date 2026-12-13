import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readingTimeMinutes } from '@/core/reading';

/**
 * Le répertoire des modules est la source de vérité des appelants : chaque
 * module déclare ses variantes dans `module.ts`. Les barrels de composants sont
 * la source de vérité des rendus : les noms de composants exportés et les
 * unions `…Variant` qu'ils exposent. Aucun chemin de module, aucun
 * nom de variante et aucun composant n'est codé en dur ici.
 */
const KINDS = ['card', 'list', 'single', 'ui'] as const;
type Kind = (typeof KINDS)[number];

interface ModuleSource {
  dir: string;
  declared: Record<Kind, string[]>;
  removals: Set<string>;
  renderers: string[];
  variantValues: string[];
}

const root = process.cwd();
const modulesDir = path.join(root, 'src', 'modules');

function walk(dir: string, visit: (file: string) => void): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, visit);
    else visit(full);
  }
}

function jsonBody(source: string, marker: string): string {
  const start = source.indexOf(marker);
  if (start < 0) return '';
  const open = source.indexOf('{', start);
  if (open < 0) return '';
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, index);
    }
  }
  return '';
}

function parseDeclarations(source: string): Record<Kind, string[]> {
  const body = jsonBody(source, 'defineModulePresentations(');
  const parsed = {} as Record<Kind, string[]>;
  for (const kind of KINDS) {
    const match = new RegExp(`\\b${kind}\\s*:\\s*\\[([^\\]]*)\\]`).exec(body);
    parsed[kind] = match
      ? [...match[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((value) => value[1])
      : [];
  }
  return parsed;
}

// Une suppression est documentée quand un commentaire du module explique
// qu'une variante n'a pas d'appelant, a été retirée ou n'a pas de rendu.
const REMOVAL_PHRASE = /(?:n['’]a\s+(?:pas|aucun)\s+appelant|aucun appelant|pas d['’]appelant|no caller|without a caller|no\s+[^.]{0,100}?\s+renderer|removed|retired|retir\w*|supprim\w*|not declared|pas de\s+[^.]{0,40}?\s+distincte)/gi;
const COMMENT_TOKEN = /[`'“"]([^`'“"]+)[`'”"]|«([^»]+)»|\b[A-Z][A-Za-z]+\b/g;

function parseRemovals(source: string): Set<string> {
  const comments = source
    .split('\n')
    .filter((line) => /^\s*\/\//.test(line))
    .map((line) => line.replace(/^\s*\/\/\s?/, ''))
    .join(' ');
  const words = new Set<string>();
  for (const phrase of comments.matchAll(REMOVAL_PHRASE)) {
    const from = Math.max(0, phrase.index - 90);
    const window = comments.slice(from, phrase.index + phrase[0].length + 90);
    for (const token of window.matchAll(COMMENT_TOKEN)) {
      const value = token[1] ?? token[2] ?? token[0];
      for (const word of value.toLowerCase().split(/[^a-z0-9]+/)) {
        if (word) words.add(word);
      }
    }
  }
  return words;
}

function collectRenderers(moduleDir: string): { renderers: string[]; variantValues: string[] } {
  const componentsDir = path.join(moduleDir, 'components');
  const renderers = new Set<string>();
  const variantValues = new Set<string>();
  if (!fs.existsSync(componentsDir)) return { renderers: [], variantValues: [] };

  const barrels: string[] = [];
  walk(componentsDir, (file) => {
    if (path.basename(file) === 'index.ts') barrels.push(file);
  });

  for (const barrel of barrels) {
    const source = fs.readFileSync(barrel, 'utf8');
    for (const exported of source.matchAll(/export\s*\{\s*default as\s+(\w+)/g)) {
      renderers.add(exported[1]);
    }
    for (const reference of source.matchAll(/from\s+['"]\.\/([^'"]+)\.astro['"]/g)) {
      const expected = path.join(path.dirname(barrel), `${reference[1]}.astro`);
      let component = expected;
      if (!fs.existsSync(component)) {
        walk(componentsDir, (file) => {
          if (path.basename(file) === `${reference[1]}.astro`) component = file;
        });
      }
      if (!fs.existsSync(component)) continue;
      const astro = fs.readFileSync(component, 'utf8');
      for (const type of astro.matchAll(/\btype\s+\w+Variant\s*=\s*([^;]+);/g)) {
        for (const value of type[1].matchAll(/['"]([^'"]+)['"]/g)) variantValues.add(value[1]);
      }
    }
  }
  return { renderers: [...renderers], variantValues: [...variantValues] };
}

const modules: ModuleSource[] = fs.readdirSync(modulesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(modulesDir, entry.name, 'module.ts')))
  .map((entry) => {
    const dir = path.join(modulesDir, entry.name);
    const source = fs.readFileSync(path.join(dir, 'module.ts'), 'utf8');
    return {
      dir: entry.name,
      declared: parseDeclarations(source),
      removals: parseRemovals(source),
      ...collectRenderers(dir),
    };
  });

const words = (value: string) => value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const kebab = (value: string) => value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

function isDocumented(variant: string, mod: ModuleSource): boolean {
  const tokens = [...mod.removals];
  return words(variant).every((word) => tokens.some((token) => token.includes(word)));
}

function isRendered(variant: string, mod: ModuleSource): boolean {
  // `default` est le rendu implicite du composant principal d'une entité.
  if (variant === 'default') return true;
  if (mod.variantValues.includes(variant)) return true;
  return mod.renderers.some((name) => words(variant).every((word) => kebab(name).includes(word)));
}

describe('présentations multi-format', () => {
  it('couvre chaque module du répertoire', () => {
    expect(modules.length).toBeGreaterThan(0);
    expect(new Set(modules.map((mod) => mod.dir)).size).toBe(modules.length);
    for (const mod of modules) {
      expect(Object.keys(mod.declared).sort()).toEqual([...KINDS].sort());
    }
  });

  for (const mod of modules) {
    it(`${mod.dir} : chaque variante déclarée a un rendu ou une suppression documentée`, () => {
      const declared = KINDS.flatMap((kind) => mod.declared[kind]);
      // `default` est le rendu implicite du composant principal, même quand le
      // module n'expose pas encore de barrel de composants.
      if (declared.some((variant) => variant !== 'default')) {
        expect(mod.renderers.length).toBeGreaterThan(0);
      }

      // Le type de variante exporté par un barrel est le rendu d'une carte.
      for (const variant of mod.declared.card) {
        expect(
          isRendered(variant, mod) || isDocumented(variant, mod),
          `${mod.dir} : la variante "${variant}" n'a ni rendu ni suppression documentée`,
        ).toBe(true);
      }

      // Réciproquement, un rendu annoncé est appelé par le module ou retiré.
      for (const variant of mod.variantValues) {
        expect(
          declared.includes(variant) || isDocumented(variant, mod),
          `${mod.dir} : le rendu "${variant}" n'est ni déclaré ni documenté comme retiré`,
        ).toBe(true);
      }
    });
  }

  it('estime le temps de lecture à partir des mots visibles', () => {
    expect(readingTimeMinutes(null)).toBe(1);
    expect(readingTimeMinutes('word '.repeat(220))).toBe(1);
    expect(readingTimeMinutes('word '.repeat(221))).toBe(2);
    expect(readingTimeMinutes('# Title\n**bold** `.repeat(200)`')).toBe(1);
  });
});
