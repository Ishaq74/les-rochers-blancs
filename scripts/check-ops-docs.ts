import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const opsDir = path.join(root, 'docs', 'operations');
const refDir = path.join(opsDir, 'reference');
const publishedDirs = [opsDir, path.join(root, 'docs', 'deployment'), path.join(root, 'docs', 'onrender')];
const errors: string[] = [];

/** Every internal markdown link must resolve to a file and, when present, a heading. */
function walkMarkdown(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMarkdown(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

/** Fenced blocks are not prose: they hold no headings and no links to check. */
function stripFences(content: string): string {
  const lines: string[] = [];
  let inside = false;
  for (const line of content.split('\n')) {
    if (/^\s*```/.test(line)) {
      inside = !inside;
      continue;
    }
    if (!inside) lines.push(line);
  }
  return lines.join('\n');
}

/** GitHub-style slug: lowercase, no accents, no punctuation, spaces to hyphens. */
function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const headingCache = new Map<string, Set<string>>();
function headingsFor(file: string): Set<string> {
  const cached = headingCache.get(file);
  if (cached) return cached;
  const slugs = new Set<string>();
  for (const line of stripFences(fs.readFileSync(file, 'utf8')).split('\n')) {
    const heading = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) slugs.add(slugify(heading[1]));
  }
  headingCache.set(file, slugs);
  return slugs;
}

const pages = publishedDirs.flatMap((dir) => walkMarkdown(dir));
const linkPattern = /(?<!!)\[([^\]\n]+)\]\(([^)\s]+)\)/g;

for (const file of pages) {
  const source = stripFences(fs.readFileSync(file, 'utf8'));
  for (const match of source.matchAll(linkPattern)) {
    const target = match[2];
    if (/^(?:https?:|mailto:)/i.test(target)) continue;
    const hash = target.indexOf('#');
    const pathPart = hash === -1 ? target : target.slice(0, hash);
    const anchor = hash === -1 ? '' : target.slice(hash + 1);
    const resolved = pathPart === '' ? file : path.resolve(path.dirname(file), pathPart);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      errors.push(`${path.relative(root, file)} : lien introuvable « ${target} »`);
      continue;
    }
    if (anchor && !headingsFor(resolved).has(slugify(decodeURIComponent(anchor)))) {
      errors.push(`${path.relative(root, file)} : ancre introuvable « ${target} »`);
    }
  }
}

/** Coverage, both ways: an entry names a real export, every export has an entry. */
const refFiles = fs.readdirSync(refDir).filter((file) => file.endsWith('.md')).sort();
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
  scripts?: Record<string, string>;
};
const scripts = packageJson.scripts ?? {};
const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

function mentionFor(entry: string): string {
  return entry.startsWith('pnpm-')
    ? `pnpm ${entry.slice('pnpm-'.length).replace('-', ':')}`
    : entry;
}

for (const file of refFiles) {
  const name = file.replace(/\.md$/, '');
  if (name.startsWith('pnpm-')) {
    const script = mentionFor(name).slice('pnpm '.length);
    if (!Object.prototype.hasOwnProperty.call(scripts, script)) {
      errors.push(`reference/${file} : script package.json introuvable « ${script} »`);
    }
  } else {
    const declared = new RegExp(`^\\s*#?\\s*${escapeRegExp(name)}\\s*=`, 'm');
    if (!declared.test(envExample)) {
      errors.push(`reference/${file} : clé absente de .env.example « ${name} »`);
    }
  }
}

const commands = ['db:wait', 'db:baseline', 'db:migrate', 'db:seed', 'seed:admin', 'db:check', 'check:migrations'];
const envVars = ['DATABASE_URL', 'SITE_URL', 'PGSSLMODE', 'DB_WAIT_MAX_ATTEMPTS', 'DB_WAIT_DELAY_MS'];
const entries = new Set(refFiles);
for (const command of commands) {
  const expected = `pnpm-${command.replace(':', '-')}.md`;
  if (!entries.has(expected)) errors.push(`commande « ${command} » sans entrée dans reference/${expected}`);
}
for (const variable of envVars) {
  const expected = `${variable}.md`;
  if (!entries.has(expected)) errors.push(`variable « ${variable} » sans entrée dans reference/${expected}`);
}

/** Every Guide and every Reference entry points back to a concept in Learn. */
const guidesAndEntries = [
  ...pages.filter((file) => file.split(path.sep).includes('guides')),
  ...refFiles.map((file) => path.join(refDir, file)),
];
for (const file of guidesAndEntries) {
  const source = stripFences(fs.readFileSync(file, 'utf8'));
  const links = [...source.matchAll(linkPattern)].map((match) => match[2]);
  if (!links.some((target) => target.includes('learn.md#'))) {
    errors.push(`${path.relative(root, file)} : aucun lien vers learn.md#`);
  }
}

/** Cross-links: every inline-code mention of an export links to its entry. */
const learnAndGuides = pages.filter((file) =>
  file === path.join(opsDir, 'learn.md') || file.split(path.sep).includes('guides'));
for (const file of learnAndGuides) {
  const source = stripFences(fs.readFileSync(file, 'utf8'));
  for (const match of source.matchAll(/`([^`\n]+)`/g)) {
    const mention = match[1].trim();
    const entry = refFiles.map((name) => name.replace(/\.md$/, ''))
      .find((name) => mentionFor(name) === mention);
    if (!entry) continue;
    const start = source.lastIndexOf('\n', match.index ?? 0) + 1;
    const end = source.indexOf('\n', match.index ?? 0);
    const line = source.slice(start, end < 0 ? source.length : end);
    const linked = new RegExp(`\\]\\([^)]*${escapeRegExp(entry)}\\.md(?:#[^)]*)?\\)`).test(line);
    if (!linked) {
      errors.push(`${path.relative(root, file)} : mention « ${mention} » sans lien vers reference/${entry}.md`);
    }
  }
}

/** Examples: every fenced block is explicitly marked as not compiled code. */
const NOT_CODE = new Set(['text', 'bash', 'ini', 'dotenv', 'yaml']);
for (const file of pages) {
  let open = false;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const fence = /^\s*```([^\s`]*)\s*$/.exec(line);
    if (!fence) continue;
    if (!open && !NOT_CODE.has(fence[1])) {
      errors.push(`${path.relative(root, file)} : bloc de code sans marqueur « non code » (${fence[1] || 'aucun'})`);
    }
    open = !open;
  }
  if (open) errors.push(`${path.relative(root, file)} : bloc de code non fermé`);
}

/** URL list and redirects: a rename must leave a permanent alias. */
function relativeUrl(file: string): string {
  return path.relative(root, file).replace(/\\/g, '/');
}
const generatedUrls = [...new Set(pages.flatMap((file) => [
  relativeUrl(file),
  ...[...headingsFor(file)].map((anchor) => `${relativeUrl(file)}#${anchor}`),
]))].sort();
const committedUrls = fs.readFileSync(path.join(opsDir, 'urls.txt'), 'utf8')
  .split(/\r?\n/).map((line) => line.trim()).filter(Boolean).sort();
if (generatedUrls.join('\n') !== committedUrls.join('\n')) {
  errors.push('liste d’URL obsolète : régénérer docs/operations/urls.txt');
}
const aliases = new Map<string, string>();
for (const line of fs.readFileSync(path.join(opsDir, 'redirects.txt'), 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const parts = trimmed.split(/\s*->\s*/);
  if (parts.length === 2) aliases.set(parts[0], parts[1]);
}
const current = new Set(generatedUrls);
for (const oldUrl of committedUrls) {
  if (!current.has(oldUrl) && !aliases.has(oldUrl)) {
    errors.push(`URL supprimée sans redirection : ${oldUrl}`);
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(`check-ops-docs: ${pages.length} pages, ${refFiles.length} entries, ${generatedUrls.length} urls, OK`);
