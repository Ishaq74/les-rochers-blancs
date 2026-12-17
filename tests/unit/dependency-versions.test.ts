import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (relative: string) => readFileSync(resolve(process.cwd(), relative), 'utf8');

// Independent source of truth: the latest published versions confirmed against
// the npm registry for tickets #77 (development tools) and #78 (runtime libraries).
// The four framework packages already have their own home in framework-baseline.test.ts.
const DEV_TOOLS = {
  '@astrojs/check': '^0.9.12',
  '@iconify-json/circle-flags': '^1.2.15',
  '@iconify-json/mdi': '^1.2.3',
  '@iconify-json/openmoji': '^1.2.36',
  '@tailwindcss/vite': '^4.3.5',
  '@types/node': '^26.6.12',
  '@types/nodemailer': '^8.0.2',
  'drizzle-kit': '^0.31.11',
  tailwindcss: '^4.3.5',
  tsx: '^4.23.16',
  typescript: '7.0.2',
  vitest: '^5.1.2',
} as const;

const RUNTIME_LIBRARIES = {
  '@opentelemetry/api': '^1.10.0',
  '@tabler/icons': '^3.59.0',
  '@tailwindcss/forms': '^0.5.11',
  'better-auth': '^1.7.30',
  'date-fns': '^4.4.0',
  'drizzle-orm': '^0.45.4',
  'embla-carousel': '^8.6.0',
  nodemailer: '^10.6.7',
  postgres: '^4.3.0',
  sharp: '^0.35.6',
  'tailwind-merge': '^3.7.3',
  'tailwind-variants': '^4.1.0',
  'tw-animate-css': '^1.5.0',
  zod: '^4.6.7',
} as const;

const EXPECTED: Record<string, string> = { ...DEV_TOOLS, ...RUNTIME_LIBRARIES };

const packageJson = JSON.parse(read('package.json')) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

// pnpm writes CRLF on Windows; normalize before matching line-anchored blocks.
const lockfile = read('pnpm-lock.yaml').replace(/\r\n/g, '\n');

// The importer block is the one home for declared specifiers and resolved versions.
const importerEntries = (section: 'dependencies' | 'devDependencies') => {
  // The lockfile opens with a nested pnpm self-lockfile, so anchor on the
  // project importer that actually holds the declared dependencies.
  const anchor = lockfile.indexOf('    dependencies:\n');
  const devStart = lockfile.indexOf('    devDependencies:\n', anchor);
  const start = section === 'dependencies' ? anchor : devStart;
  const end = section === 'dependencies' ? devStart : lockfile.indexOf('\npackages:\n', start);
  const block = lockfile.slice(start, end);
  const entries = new Map<string, { specifier: string; version: string }>();
  for (const match of block.matchAll(/^      '?([^'\n]+?)'?:\n        specifier: (\S+)\n        version: (\S+)/gm)) {
    entries.set(match[1], { specifier: match[2], version: match[3] });
  }
  return entries;
};

describe('dependency versions', () => {
  it('declares the latest published development tools', () => {
    for (const [name, version] of Object.entries(DEV_TOOLS)) {
      expect(packageJson.devDependencies?.[name], name).toBe(version);
    }
  });

  it('declares the latest published runtime libraries', () => {
    for (const [name, version] of Object.entries(RUNTIME_LIBRARIES)) {
      expect(packageJson.dependencies?.[name], name).toBe(version);
    }
  });

  it('resolves every declared dependency to its expected version in the lockfile', () => {
    const sections = {
      dependencies: importerEntries('dependencies'),
      devDependencies: importerEntries('devDependencies'),
    };
    for (const [name, declared] of Object.entries(EXPECTED)) {
      const section = name in DEV_TOOLS ? 'devDependencies' : 'dependencies';
      const entry = sections[section].get(name);
      expect(entry, `${section}.${name}`).toBeDefined();
      expect(entry?.specifier, `${name} specifier`).toBe(declared);
      // A peer suffix such as "(typescript@7.0.2)" is not part of the version.
      expect(entry?.version.split('(')[0], `${name} resolved`).toBe(declared.replace(/^\^/, ''));
    }
  });
});
