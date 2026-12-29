import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const referenceDir = path.join(docsDir, 'operations', 'reference');
const urlRegistryPath = path.join(docsDir, 'operations', 'urls.txt');
const errors: string[] = [];

function walkMarkdown(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMarkdown(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) out.push(full);
  }
  return out.sort();
}

function relativePath(file: string): string {
  return path.relative(root, file).split(path.sep).join('/');
}

/** Remove fenced code blocks but preserve line positions for diagnostics. */
function stripFences(content: string, file: string): string {
  const lines = content.split(/\r?\n/);
  const output: string[] = [];
  let fence: { marker: string; length: number; line: number } | undefined;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const match = /^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(line);
    if (match) {
      const marker = match[1][0];
      if (!fence) {
        if (!match[2].trim()) {
          errors.push(relativePath(file) + ':' + (index + 1) + ' : bloc de code sans identifiant de langage (ex. `text`, `bash`, `json`)');
        }
        fence = { marker, length: match[1].length, line: index + 1 };
      } else if (marker === fence.marker && match[1].length >= fence.length && match[2].trim() === '') {
        fence = undefined;
      }
      output.push('');
      continue;
    }
    output.push(fence ? '' : line);
  }

  if (fence) errors.push(relativePath(file) + ':' + fence.line + ' : bloc de code non fermé');
  return output.join('\n');
}

/** Match common GitHub heading IDs, including suffixes for duplicate headings. */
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

function resolveMarkdownTarget(sourceFile: string, target: string): { file?: string; anchor?: string } {
  const cleaned = target.trim().replace(/^<|>$/g, '');
  if (!cleaned || cleaned.startsWith('//') ||
      /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(cleaned)) return {};

  const hashIndex = cleaned.indexOf('#');
  const beforeHash = hashIndex < 0 ? cleaned : cleaned.slice(0, hashIndex);
  const rawAnchor = hashIndex < 0 ? undefined : cleaned.slice(hashIndex + 1);
  const pathPart = beforeHash.split('?')[0];
  const decodedAnchor = rawAnchor ? safeDecode(rawAnchor) : undefined;
  if (rawAnchor && decodedAnchor === undefined) return { file: sourceFile, anchor: '__INVALID_URL_ENCODING__' };

  const decodedPath = pathPart ? safeDecode(pathPart) : '';
  if (decodedPath === undefined) return { file: sourceFile, anchor: '__INVALID_URL_ENCODING__' };

  // A single leading slash is repository-root-relative. Protocol-relative URLs
  // (//host/path) were excluded above.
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
  // Inline Markdown links only. Reference-style links and raw HTML links are intentionally
  // outside this check; keep important navigation in ordinary [label](path) form.
  const linkPattern = /(?<!!)\[[^\]\n]+\]\((<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

  for (const file of files) {
    const relative = relativePath(file);
    // Historical snapshots retain links as they appeared at their original
    // locations. Their old relative paths are intentionally not rewritten.
    if (relative.startsWith('docs/archive/') ||
        relative === 'docs/audits/pre-prod-audit-2026-12-18.md') continue;

    const source = stripFences(fs.readFileSync(file, 'utf8'), file);
    for (const match of source.matchAll(linkPattern)) {
      const target = match[1].replace(/^<|>$/g, '');
      const resolved = resolveMarkdownTarget(file, target);
      if (!resolved.file) continue;

      if (!fs.existsSync(resolved.file) || !fs.statSync(resolved.file).isFile()) {
        const line = source.slice(0, match.index ?? 0).split('\n').length;
        errors.push(relativePath(file) + ':' + line + ' : lien local introuvable « ' + target + ' »');
        continue;
      }

      if (resolved.anchor) {
        if (!headingsFor(resolved.file).has(resolved.anchor)) {
          const line = source.slice(0, match.index ?? 0).split('\n').length;
          errors.push(relativePath(file) + ':' + line + ' : ancre introuvable « ' + target + ' »');
        }
      }
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function checkReferenceCoverage(): void {
  if (!fs.existsSync(referenceDir)) {
    errors.push('docs/operations/reference : dossier absent');
    return;
  }

  const refFiles = fs.readdirSync(referenceDir).filter((file) => file.endsWith('.md')).sort();
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  const scripts = packageJson.scripts ?? {};
  const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

  for (const file of refFiles) {
    const name = file.replace(/\.md$/, '');
    if (name.startsWith('pnpm-')) {
      const command = name.slice('pnpm-'.length).replace('-', ':');
      if (!Object.prototype.hasOwnProperty.call(scripts, command)) {
        errors.push('operations/reference/' + file + ' : script package.json introuvable « ' + command + ' »');
      }
    } else {
      const declaration = new RegExp('^\\s*#?\\s*' + escapeRegExp(name) + '\\s*=', 'm');
      if (!declaration.test(envExample)) {
        errors.push('operations/reference/' + file + ' : variable absente de .env.example « ' + name + ' »');
      }
    }
  }

  // This is the deliberately small, operator-facing reference contract. It does
  // not require a separate page for every development/test script in package.json.
  const requiredCommands = ['db:wait', 'db:baseline', 'db:migrate', 'db:seed', 'seed:admin', 'db:check', 'check:migrations'];
  const requiredVariables = [
    'DATABASE_URL', 'BETTER_AUTH_SECRET', 'SITE_URL', 'PGSSLMODE',
    'DB_WAIT_MAX_ATTEMPTS', 'DB_WAIT_DELAY_MS', 'HOST', 'PORT',
    'UPLOADS_DIR', 'ASTRO_ADAPTER',
  ];

  for (const command of requiredCommands) {
    const entry = 'pnpm-' + command.replace(':', '-') + '.md';
    if (!refFiles.includes(entry)) errors.push('commande ' + command + ' sans référence operations/reference/' + entry);
  }
  for (const variable of requiredVariables) {
    const entry = variable + '.md';
    if (!refFiles.includes(entry)) errors.push('variable ' + variable + ' sans référence operations/reference/' + entry);
  }
}

function checkRedirectManifest(files: string[]): void {
  const redirectsPath = path.join(docsDir, 'operations', 'redirects.txt');
  if (!fs.existsSync(redirectsPath)) {
    errors.push('docs/operations/redirects.txt : manifeste absent');
    return;
  }

  const known = new Set<string>();
  for (const file of files) {
    const relative = relativePath(file);
    known.add(relative);
    for (const slug of headingsFor(file)) known.add(relative + '#' + slug);
  }

  const lines = fs.readFileSync(redirectsPath, 'utf8').split(/\r?\n/);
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
    errors.push("registre d'URL obsolète : " + actual.length + ' entrées présentes, ' + expected.length +
      ' attendues. Exécutez pnpm check:ops-docs -- --write-urls pour le régénérer.');
  }
}

const docsFiles = walkMarkdown(docsDir);
const rootReadme = path.join(root, 'README.md');
const checkedFiles = fs.existsSync(rootReadme) ? [rootReadme, ...docsFiles] : docsFiles;

checkLinks(checkedFiles);
checkReferenceCoverage();
checkRedirectManifest(docsFiles);
checkUrlRegistry(docsFiles);

if (process.argv.includes('--write-urls')) {
  const urls = generatedUrlRegistry(docsFiles);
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
  ' Markdown pages, internal links, reference coverage, redirects and URL registry OK',
);
