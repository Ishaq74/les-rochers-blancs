/**
 * Décisions pures des garde-fous de contrat. Le script `check-module-contracts`
 * collecte les fichiers et lui passe ces décisions ; les tests exercent les
 * mêmes décisions avec des fixtures volontairement cassées.
 */

export interface SourceFile {
  path: string;
  source: string;
}

/** Une action déclarée dans un module doit être enregistrée sur le serveur. */
export function findMissingActionRegistrations(
  monolith: string,
  actionFiles: readonly SourceFile[],
): string[] {
  const declared = new Set<string>();
  for (const { source } of actionFiles) {
    for (const match of source.matchAll(/^\s{2}(\w+):\s*defineAction/gm)) declared.add(match[1]);
  }
  return [...declared]
    .filter((name) => !new RegExp(`^\\s{2}${name}\\s*:`, 'm').test(monolith))
    .map((name) => `server is missing module action ${name}`);
}

/** Un drapeau de capacité doit refléter le fournisseur réellement déclaré. */
export function findStaleCapabilityFlags(
  location: string,
  source: string,
  capabilities: readonly string[],
  expected: (capability: string) => boolean | undefined,
): string[] {
  const pattern = new RegExp(`\\b(${capabilities.join('|')})\\s*:\\s*(true|false)\\b`, 'g');
  const errors: string[] = [];
  for (const flag of source.matchAll(pattern)) {
    const actual = flag[2] === 'true';
    const wanted = expected(flag[1]);
    if (wanted !== undefined && actual !== wanted) {
      errors.push(`${location} : le drapeau ${flag[1]} contredit le fournisseur déclaré`);
    }
  }
  return errors;
}

/** Chaque module possède au moins un test de sa seam publique. */
export function findUntestedModules(
  moduleNames: readonly string[],
  testFileNames: readonly string[],
): string[] {
  return moduleNames
    .filter((name) => !testFileNames.some((file) => file.startsWith(`${name.toLowerCase()}-`)))
    .map((name) => `src/modules/${name} n'a aucun test`);
}

/** Sous src/pages/, un fichier .ts est un gestionnaire de route, pas un helper. */
export function findNonRouteTypeScriptFiles(files: readonly SourceFile[]): string[] {
  const routeHandler = /\bexport\s+(?:const|async\s+function|function)\s+(?:GET|POST|PUT|PATCH|DELETE|ALL|OPTIONS|HEAD)\b/;
  return files
    .filter(({ source }) => !routeHandler.test(source))
    .map(({ path }) =>
      `${path} is not a route handler; move shared contracts and helpers to src/core/ or the owning module`);
}

export const PRESENTATION_KINDS = ['card', 'list', 'single', 'ui'] as const;
export type PresentationKind = (typeof PRESENTATION_KINDS)[number];
export type PresentationGrammar = Record<PresentationKind, string[]>;

export interface PresentationAudit {
  module: string;
  declared: PresentationGrammar;
  renderers: ReadonlySet<string>;
  renderedVariants: ReadonlySet<string>;
  sharedRenderers: ReadonlySet<string>;
  isDocumented: (variant: string) => boolean;
  documentedKinds?: readonly string[];
}

const words = (value: string): string[] => value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const kebab = (value: string): string => value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/**
 * Refuse trois orphelins : une variante déclarée sans rendu, un rendu non
 * déclaré et une présentation déclarée alors que le module n'expose aucun
 * composant. Le rendu implicite `default` est couvert par le composant
 * principal ; les variantes nommées exigent un composant ou une documentation.
 */
export function findUnrenderedPresentations(audit: PresentationAudit): string[] {
  const location = `src/modules/${audit.module}`;
  const documentedKinds = new Set(audit.documentedKinds ?? []);
  const declaredVariants = PRESENTATION_KINDS.flatMap((kind) => audit.declared[kind]);
  const isRendered = (variant: string): boolean =>
    variant === 'default'
    || audit.renderedVariants.has(variant)
    || [...audit.renderers, ...audit.sharedRenderers]
      .some((renderer) => words(variant).every((word) => kebab(renderer).includes(word)));

  const errors: string[] = [];
  if (declaredVariants.some((variant) => variant !== 'default') && audit.renderers.size === 0) {
    errors.push(`${location} déclare des variantes de présentation sans composant de rendu`);
  }
  for (const kind of PRESENTATION_KINDS) {
    for (const variant of audit.declared[kind]) {
      if (!isRendered(variant) && !audit.isDocumented(variant) && !documentedKinds.has(kind)) {
        errors.push(`${location} : la variante "${variant}" déclarée n'a aucun rendu`);
      }
    }
  }
  for (const variant of audit.renderedVariants) {
    if (!declaredVariants.includes(variant) && !audit.isDocumented(variant)) {
      errors.push(`${location} : la variante "${variant}" n'est ni déclarée ni documentée comme retirée`);
    }
  }
  for (const kind of PRESENTATION_KINDS) {
    if (audit.declared[kind].length > 0 && audit.renderers.size === 0 && !documentedKinds.has(kind)) {
      errors.push(`${location} : la présentation "${kind}" est déclarée sans composant de rendu`);
    }
  }
  return errors;
}
