import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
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
        fence = { marker: match[1][0], length: match[1].length, line: index + 1 };
      } else if (match[1][0] === fence.marker && match[1].length >= fence.length && match[2].trim() === '') {
        fence = undefined;
      }
      output.push('');
      continue;
    }
    output.push(fence ? '' : line);
  }

  if (fence) {
    errors.push(relativePath(file) + ':' + fence.line + ' : bloc de code non fermé');
  }
  return output.join('\n');
}

function slugifyHeading(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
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

  // Site routes such as /api/health are not repository files. Repository-root
  // links are checked only when they explicitly target /docs/.
  if (decodedPath.startsWith('/') && !decodedPath.startsWith('/docs/')) return {};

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
    // Archived snapshots preserve historical paths and are not active guides.
    if (relative.startsWith('docs/archive/')) continue;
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

      if (resolved.anchor && path.extname(resolved.file).toLowerCase() === '.md' &&
          !headingsFor(resolved.file).has(resolved.anchor)) {
        const line = source.slice(0, match.index ?? 0).split('\n').length;
        errors.push(relative + ':' + line + ' : ancre introuvable « ' + target + ' »');
      }
    }
  }
}

const markdownFiles = walkMarkdown(docsDir);
const rootFiles = ['README.md', 'AGENTS.md', 'CODING_STANDARDS.md', 'GLOSSARY.md']
  .map((file) => path.join(root, file))
  .filter((file) => fs.existsSync(file));
const checkedFiles = [...rootFiles, ...markdownFiles];

// Fences are checked on every Markdown file, including archives. Archive links
// are intentionally excluded from link resolution because their purpose is to
// preserve the old text and its original relative paths.
for (const file of checkedFiles) stripFences(fs.readFileSync(file, 'utf8'), file);
checkLinks(checkedFiles);

if (errors.length > 0) {
  for (const error of [...new Set(errors)]) console.error(error);
  process.exitCode = 1;
} else {
  console.log('check-docs: ' + checkedFiles.length + ' Markdown files; local links, anchors and fenced blocks OK');
}
