import fs from 'node:fs';
import path from 'node:path';
import {
  findMissingActionRegistrations,
  findNonRouteTypeScriptFiles,
  findStaleCapabilityFlags,
  findUnrenderedPresentations,
  findUntestedModules,
  PRESENTATION_KINDS,
  type PresentationGrammar,
  type SourceFile,
} from '../src/core/contract-guardrails';
import { buildsRowsInClient, clientRowRenderers } from '../src/core/module-contract-rules';
import { MODULE_CAPABILITIES } from '../src/core/modules';

const root = process.cwd();
const errors: string[] = [];

const walkFiles = (dir: string, visit: (full: string, name: string) => void) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, visit);
    else visit(full, entry.name);
  }
};

const jsonBody = (source: string, marker: string): string => {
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
};

const modulesDir = path.join(root, 'src/modules');
for (const entry of fs.readdirSync(modulesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  if (!fs.existsSync(path.join(modulesDir, entry.name, 'module.ts'))) {
    errors.push(`src/modules/${entry.name} has no module.ts contract`);
  }
}

const monolith = fs.readFileSync(path.join(root, 'src/actions/index.ts'), 'utf8');
const actionFiles: SourceFile[] = [];
walkFiles(modulesDir, (full, name) => {
  if (name === 'index.ts' && full.includes(`${path.sep}actions${path.sep}`)) {
    actionFiles.push({ path: path.relative(root, full), source: fs.readFileSync(full, 'utf8') });
  }
});

// Les barrels d'actions sont la source de vérité : un nom retiré d'un module
// ne doit pas rester ici comme garde inopérante, et toute nouvelle action est
// immédiatement couverte sans devoir compléter une liste parallèle.
const moduleActionNames = new Set<string>();
for (const { source } of actionFiles) {
  for (const match of source.matchAll(/^\s{2}(\w+):\s*defineAction/gm)) {
    moduleActionNames.add(match[1]);
  }
}
for (const name of moduleActionNames) {
  if (new RegExp(`^\\s{2}${name}\\s*:\\s*defineAction\\b`, 'm').test(monolith)) {
    errors.push(`${name} is still defined in src/actions/index.ts`);
  }
}
errors.push(...findMissingActionRegistrations(monolith, actionFiles));

const componentModules = fs.readdirSync(modulesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(modulesDir, entry.name, 'components')))
  .map((entry) => entry.name);
for (const domain of componentModules) {
  const domainPages = path.join(root, 'src/pages/[lang]', domain);
  if (!fs.existsSync(domainPages)) continue;
  walkFiles(domainPages, (full, name) => {
    if (!name.endsWith('.astro')) return;
    const source = fs.readFileSync(full, 'utf8');
    if (/<(Button|Card|CardHeader|CardTitle|CardContent|Badge|Input)\b/.test(source)) {
      errors.push(`${path.relative(root, full)} renders domain markup instead of a module component`);
    }
  });
}

// Ni les pages admin ni les composants admin de module ne construisent des
// lignes de liste côté client. Le renderer de l'éditeur CMS est autorisé.
for (const dir of [path.join(root, 'src/pages/admin'), path.join(root, 'src/modules')]) {
  walkFiles(dir, (full, name) => {
    if (!name.endsWith('.astro')) return;
    const source = fs.readFileSync(full, 'utf8');
    const renderers = clientRowRenderers(source);
    const buildsRows = buildsRowsInClient(source) && (renderers.length > 0 || full.includes(`${path.sep}admin${path.sep}`));
    if (buildsRows) {
      errors.push(`${path.relative(root, full)} builds list rows from client code`);
    }
    if (renderers.length > 0) {
      errors.push(`${path.relative(root, full)} still uses a client list renderer: ${renderers.join(', ')}`);
    }
  });
}

const categoryAdminPage = path.join(root, 'src/pages/admin/blog-categories.astro');
if (fs.existsSync(categoryAdminPage)) {
  const source = fs.readFileSync(categoryAdminPage, 'utf8');
  if (!source.includes("@/modules/blog/components")) {
    errors.push('src/pages/admin/blog-categories.astro must render the BlogCategoryAdminPanel module component');
  }
  if (/<table\b/.test(source)) {
    errors.push('src/pages/admin/blog-categories.astro builds domain markup instead of a module component');
  }
}

// L'UI domaine-neutre vit dans src/components/engagement, pas dans un module.
const genericNames = new Set(['ShareBar.astro', 'ReactionBar.astro']);
walkFiles(modulesDir, (full, name) => {
  if (genericNames.has(name)) {
    errors.push(`${path.relative(root, full)} is a domain-neutral component; move it to src/components/engagement/`);
  }
});

// Les pages sont des adaptateurs : les métadonnées structurées appartiennent
// au module (src/modules/<domain>/seo/), jamais à la page.
walkFiles(path.join(root, 'src', 'pages'), (full, name) => {
  if (!name.endsWith('.astro')) return;
  const source = fs.readFileSync(full, 'utf8');
  if (/schema\.org/.test(source)
    || /\b(const|let|var)\s+(jsonLd|structuredData|seoData)\s*=\s*(\{|\[)/.test(source)) {
    errors.push(`${path.relative(root, full)} builds JSON-LD in the page; move it to src/modules/<domain>/seo/`);
  }
});

// Sous src/pages/, un fichier .ts est un gestionnaire de route. Les contrats
// partagés et les helpers de domaine appartiennent à src/core/ ou au module.
const pageTypeScriptFiles: SourceFile[] = [];
walkFiles(path.join(root, 'src', 'pages'), (full, name) => {
  if (name.endsWith('.ts')) pageTypeScriptFiles.push({ path: path.relative(root, full), source: fs.readFileSync(full, 'utf8') });
});
errors.push(...findNonRouteTypeScriptFiles(pageTypeScriptFiles));

// Un module possède une contract, des drapeaux cohérents avec ses
// fournisseurs, des variantes rendues et au moins un test de sa seam publique.
const moduleNames = fs.readdirSync(modulesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(modulesDir, entry.name, 'module.ts')))
  .map((entry) => entry.name);

const testFiles = new Map<string, string>();
walkFiles(path.join(root, 'tests'), (full, name) => {
  if (/\.test\.[cm]?[jt]sx?$/.test(name)) testFiles.set(name.toLowerCase(), full);
});

errors.push(...findUntestedModules(moduleNames, [...testFiles.keys()]));

const flagMismatch = (source: string, expected: (capability: string) => boolean | undefined, location: string) => {
  errors.push(...findStaleCapabilityFlags(location, source, MODULE_CAPABILITIES, expected));
};

for (const name of moduleNames) {
  const capabilitiesFile = path.join(modulesDir, name, 'capabilities.ts');
  const moduleFile = path.join(modulesDir, name, 'module.ts');
  if (!fs.existsSync(capabilitiesFile)) continue;
  const source = fs.readFileSync(capabilitiesFile, 'utf8');
  const implementation = jsonBody(source, 'Implementation = {');
  const implementationKeys = new Set(
    [...implementation.matchAll(/^\s{2}(\w+)\s*(?::|,)/gm)].map((match) => match[1]),
  );
  const providers: Record<string, string | undefined> = {};
  for (const match of jsonBody(source, 'defineModuleCapabilityProviders(').matchAll(
    /^\s{2}(\w+):\s*('([^']+)'|undefined|[\w]+)/gm,
  )) {
    providers[match[1]] = match[3] ?? (match[2] === 'undefined' ? undefined : match[2]);
  }

  const expectedFlag = (capability: string): boolean | undefined => {
    const provider = providers[capability];
    if (provider === undefined) return false;
    if (!implementationKeys.has(provider)) {
      errors.push(`src/modules/${name} : le fournisseur "${provider}" de ${capability} est absent de l'implémentation`);
      return undefined;
    }
    return true;
  };

  flagMismatch(source, expectedFlag, `src/modules/${name}/capabilities.ts`);
  if (fs.existsSync(moduleFile)) flagMismatch(fs.readFileSync(moduleFile, 'utf8'), expectedFlag, `src/modules/${name}/module.ts`);
  const testFile = testFiles.get(`${name.toLowerCase()}-module.test.ts`);
  if (testFile) {
    flagMismatch(fs.readFileSync(testFile, 'utf8'), expectedFlag, path.relative(root, testFile));
  }
}

const presentationKinds = PRESENTATION_KINDS;

// Les bascules et la recherche sont rendues par les composants domaine-neutre
// partagés (src/components/engagement), pas par un composant du module : ce
// sont des rendus publics au même titre que les composants du module.
const sharedRenderers = new Set<string>();
const sharedBarrel = path.join(root, 'src/components/engagement/index.ts');
if (fs.existsSync(sharedBarrel)) {
  for (const exported of fs.readFileSync(sharedBarrel, 'utf8').matchAll(/export\s*\{\s*default as\s+(\w+)/g)) {
    sharedRenderers.add(exported[1]);
  }
}

// Variantes composites sans composant dédié : leur rendu est porté par une
// vue existante ou par un composant partagé dont le nom ne contient pas tous
// les mots de la variante. Aucun commentaire de module ne sert d'autorisation.
const documentedRenderings: Readonly<Record<string, readonly string[]>> = {
  blog: ['reader-toggle'],
  booking: ['admin-panel'],
  content: ['opening-hours', 'theme-css'],
  gallery: ['section', 'standalone'],
};

for (const name of moduleNames) {
  const moduleDir = path.join(modulesDir, name);
  const source = fs.readFileSync(path.join(moduleDir, 'module.ts'), 'utf8');
  const declaration = jsonBody(source, 'defineModulePresentations(');
  const declared: PresentationGrammar = { card: [], list: [], single: [], ui: [] };
  for (const kind of presentationKinds) {
    const match = new RegExp(`\\b${kind}\\s*:\\s*\\[([^\\]]*)\\]`).exec(declaration);
    declared[kind] = match
      ? [...match[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((value) => value[1])
      : [];
  }
  const declaredVariantValues = new Set(presentationKinds.flatMap((kind) => declared[kind]));

  const renderers = new Set<string>();
  const variantValues = new Set<string>();
  const componentsDir = path.join(moduleDir, 'components');
  if (fs.existsSync(componentsDir)) {
    const barrels: string[] = [];
    walkFiles(componentsDir, (full, fileName) => {
      if (fileName === 'index.ts') barrels.push(full);
    });
    for (const barrel of barrels) {
      const barrelSource = fs.readFileSync(barrel, 'utf8');
      for (const exported of barrelSource.matchAll(/export\s*\{\s*default as\s+(\w+)/g)) {
        renderers.add(exported[1]);
      }
      for (const reference of barrelSource.matchAll(/from\s+['"]\.\/([^'"]+)\.astro['"]/g)) {
        const candidates = [path.join(path.dirname(barrel), `${reference[1]}.astro`)];
        walkFiles(componentsDir, (full, fileName) => {
          if (fileName === `${reference[1]}.astro`) candidates.push(full);
        });
        const component = candidates.find((candidate) => fs.existsSync(candidate));
        if (!component) continue;
        const astro = fs.readFileSync(component, 'utf8');
        for (const type of astro.matchAll(/\btype\s+\w+Variant\s*=\s*([^;]+);/g)) {
          for (const value of type[1].matchAll(/['"]([^'"]+)['"]/g)) {
            // Un type peut conserver une capacité interne non déclarée. Seules
            // les variantes déclarées sont des présentations à auditer.
            if (declaredVariantValues.has(value[1])) variantValues.add(value[1]);
          }
        }
      }
    }
  }

  // Chaque variante déclarée, quel que soit son kind, a un rendu dérivé des
  // barrels ou appartient à l'ensemble explicite des rendus composites.
  errors.push(...findUnrenderedPresentations({
    module: name,
    declared,
    renderers,
    renderedVariants: variantValues,
    sharedRenderers,
    isDocumented: (variant) => (documentedRenderings[name] ?? []).includes(variant),
  }));
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log('module contracts: OK');
