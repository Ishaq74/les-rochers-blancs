import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const operationReferenceDir = path.join(docsDir, 'operations', 'reference');
const configurationReferenceDir = path.join(docsDir, 'deployment', 'shared', 'reference');
const urlRegistryPath = path.join(docsDir, 'operations', 'urls.txt');
const redirectManifestPath = path.join(docsDir, 'operations', 'redirects.txt');
const errors: string[] = [];

function relativePath(file: string): string {
  return path.relative(root, file).split(path.sep).join('/');
}

function walkMarkdown(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMarkdown(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) out.push(full);
  }
  return out.sort();
}

function stripFences(content: string, file: string): string {
  const output: string[] = [];
  const lines = content.split(/\r?\n/);
  let fence: { marker: string; length: number; line: number } | undefined;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (match) {
      if (!fence) {
        if (!match[2].trim()) {
          errors.push(relativePath(file) + ':' + (index + 1) + ' : bloc de code sans identifiant de langage');
        }
        fence = { marker: match[1][0], length: match[1].length, line: index + 1 };
      } else if (match[1][0] === fence.marker && match[1].length >= fence.length && match[2].trim() === '') {
        fence = undefined;
      }
      output.push('');
      continue;
    }
    if (!fence) output.push(line);
    else output.push('');
  }

  if (fence) errors.push(relativePath(file) + ':' + fence.line + ' : bloc de code non fermé');
  return output.join('\n');
}

function slugifyHeading(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[\x60*_~]/g, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const headingCache = new Map<string, Set<string>>();

function headingsFor(file: string): Set<string> {
  const cached = headingCache.get(file);
  if (cached) return cached;

  const source = stripFences(fs.readFileSync(file, 'utf8'), file);
  const headings = new Set<string>();
  const counts = new Map<string, number>();
  for (const line of source.split('\n')) {
    const match = /^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const base = slugifyHeading(match[1]);
    if (!base) continue;
    const count = counts.get(base) ?? 0;
    headings.add(count === 0 ? base : base + '-' + count);
    counts.set(base, count + 1);
  }
  headingCache.set(file, headings);
  return headings;
}

function safeDecode(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

function resolveTarget(sourceFile: string, target: string): { file?: string; anchor?: string } {
  const cleaned = target.trim().replace(/^<|>$/g, '');
  if (!cleaned || cleaned.startsWith('//') ||
      /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(cleaned)) return {};

  const hashIndex = cleaned.indexOf('#');
  const rawPath = hashIndex < 0 ? cleaned : cleaned.slice(0, hashIndex);
  const rawAnchor = hashIndex < 0 ? undefined : cleaned.slice(hashIndex + 1);
  const pathPart = rawPath.split('?')[0];
  const decodedPath = pathPart ? safeDecode(pathPart) : '';
  const decodedAnchor = rawAnchor ? safeDecode(rawAnchor) : undefined;

  if (decodedPath === undefined || (rawAnchor && decodedAnchor === undefined)) {
    return { file: sourceFile, anchor: '__INVALID_URL_ENCODING__' };
  }

  let resolved = decodedPath
    ? decodedPath.startsWith('/')
      ? path.resolve(root, '.' + decodedPath)
      : path.resolve(path.dirname(sourceFile), decodedPath)
    : sourceFile;

  if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
    const readme = path.join(resolved, 'README.md');
    const index = path.join(resolved, 'index.md');
    resolved = fs.existsSync(readme) ? readme : index;
  }

  return { file: resolved, anchor: decodedAnchor };
}

function checkLinks(files: string[]): void {
  const linkPattern = /(?<!!)\[[^\]\n]+\]\((<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

  for (const file of files) {
    const relative = relativePath(file);
    // Historical snapshots preserve their original relative links verbatim.
    if (relative.startsWith('docs/archive/') ||
        relative === 'docs/audits/pre-prod-audit-2026-12-18.md') continue;

    const source = stripFences(fs.readFileSync(file, 'utf8'), file);
    for (const match of source.matchAll(linkPattern)) {
      const target = match[1].replace(/^<|>$/g, '');
      const resolved = resolveTarget(file, target);
      if (!resolved.file) continue;

      if (!fs.existsSync(resolved.file) || !fs.statSync(resolved.file).isFile()) {
        const line = source.slice(0, match.index ?? 0).split('\n').length;
        errors.push(relative + ':' + line + ' : lien local introuvable « ' + target + ' »');
        continue;
      }

      if (resolved.anchor && !headingsFor(resolved.file).has(resolved.anchor)) {
        const line = source.slice(0, match.index ?? 0).split('\n').length;
        errors.push(relative + ':' + line + ' : ancre introuvable « ' + target + ' »');
      }
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function checkReferenceCoverage(): void {
  if (!fs.existsSync(operationReferenceDir)) {
    errors.push('docs/operations/reference : dossier absent');
    return;
  }
  if (!fs.existsSync(configurationReferenceDir)) {
    errors.push('docs/deployment/shared/reference : dossier absent');
    return;
  }

  const operationRefs = fs.readdirSync(operationReferenceDir).filter((file) => file.endsWith('.md')).sort();
  const configurationRefs = fs.readdirSync(configurationReferenceDir).filter((file) => file.endsWith('.md')).sort();
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  const scripts = packageJson.scripts ?? {};
  const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

  for (const file of operationRefs) {
    const name = file.replace(/\.md$/, '');
    if (!name.startsWith('pnpm-')) continue;
    const command = name.slice('pnpm-'.length).replace('-', ':');
    if (!Object.prototype.hasOwnProperty.call(scripts, command)) {
      errors.push('operations/reference/' + file + ' : script package.json introuvable « ' + command + ' »');
    }
  }

  for (const file of configurationRefs) {
    const name = file.replace(/\.md$/, '');
    if (name === 'README') continue;
    const declaration = new RegExp('^\\s*#?\\s*' + escapeRegExp(name) + '\\s*=', 'm');
    if (!declaration.test(envExample)) {
      errors.push('deployment/shared/reference/' + file + ' : variable absente de .env.example « ' + name + ' »');
    }
  }

  const requiredCommands = ['db:wait', 'db:baseline', 'db:migrate', 'db:seed', 'seed:admin', 'db:check', 'check:migrations'];
  const requiredVariables = [
    'ASTRO_ADAPTER', 'BETTER_AUTH_SECRET', 'DATABASE_URL', 'DB_WAIT_DELAY_MS',
    'DB_WAIT_MAX_ATTEMPTS', 'HOST', 'PGSSLMODE', 'PORT', 'SITE_URL', 'UPLOADS_DIR',
  ];

  for (const command of requiredCommands) {
    const entry = 'pnpm-' + command.replace(':', '-') + '.md';
    if (!operationRefs.includes(entry)) errors.push('commande ' + command + ' sans fiche operations/reference/' + entry);
  }
  for (const variable of requiredVariables) {
    const entry = variable + '.md';
    if (!configurationRefs.includes(entry)) {
      errors.push('variable ' + variable + ' sans fiche deployment/shared/reference/' + entry);
    }
  }
}

function checkRedirectManifest(files: string[]): void {
  if (!fs.existsSync(redirectManifestPath)) {
    errors.push('docs/operations/redirects.txt : manifeste absent');
    return;
  }

  const known = new Set<string>();
  for (const file of files) {
    const relative = relativePath(file);
    known.add(relative);
    for (const slug of headingsFor(file)) known.add(relative + '#' + slug);
  }

  const lines = fs.readFileSync(redirectManifestPath, 'utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s*->\s*/);
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      errors.push('operations/redirects.txt:' + (index + 1) + ' : format attendu ancien -> nouveau');
      continue;
    }
    if (!known.has(parts[1])) {
      errors.push('operations/redirects.txt:' + (index + 1) + ' : cible inconnue « ' + parts[1] + ' »');
    }
  }
}

function generatedUrlRegistry(files: string[]): string[] {
  return [...new Set(files.flatMap((file) => {
    const relative = relativePath(file);
    return [relative, ...[...headingsFor(file)].map((slug) => relative + '#' + slug)];
  }))].sort();
}

function checkUrlRegistry(files: string[]): void {
  if (!fs.existsSync(urlRegistryPath)) {
    errors.push('docs/operations/urls.txt : registre absent');
    return;
  }

  const expected = generatedUrlRegistry(files);
  const actual = fs.readFileSync(urlRegistryPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .sort();

  if (expected.join('\n') !== actual.join('\n')) {
    errors.push(
      "registre d'URL obsolète : " + actual.length + ' entrées présentes, ' + expected.length +
      ' attendues. Exécutez pnpm check:ops-docs -- --write-urls.',
    );
  }
}

const markdownFiles = walkMarkdown(docsDir);
const rootReadme = path.join(root, 'README.md');
const checkedFiles = fs.existsSync(rootReadme) ? [rootReadme, ...markdownFiles] : markdownFiles;

checkLinks(checkedFiles);
checkReferenceCoverage();
checkRedirectManifest(markdownFiles);
checkUrlRegistry(markdownFiles);

if (process.argv.includes('--write-urls')) {
  const urls = generatedUrlRegistry(markdownFiles);
  fs.writeFileSync(urlRegistryPath, urls.join('\n') + '\n');
  console.log('check-ops-docs: wrote ' + urls.length + ' URLs');
  process.exit(errors.filter((error) => !error.startsWith("registre d'URL obsolète")).length > 0 ? 1 : 0);
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(
  'check-ops-docs: ' + checkedFiles.length +
  ' Markdown pages, internal links, configuration/command references, redirects and URL registry OK',
);
