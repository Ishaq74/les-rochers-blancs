import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (relative: string) => readFileSync(resolve(root, relative), 'utf8');

// Independent source of truth: the versions and the build switch settled in
// spec #73 and tickets #74/#75/#76/#80. Documentation must not drift from them.
const NODE_VERSION = '24.24.0';
const PNPM_VERSION = '12.29.0';
const ASTRO_VERSION = '7.5.2';
const ADAPTER_ENV_VAR = 'ASTRO_ADAPTER';

const readme = read('README.md');
const verification = read('docs/deployment/verification.md');

/** A `##` section, from its heading up to the next one. */
const section = (content: string, title: string) => {
  const start = content.indexOf(`## ${title}`);
  if (start === -1) return '';
  const next = content.indexOf('\n## ', start + 1);
  return content.slice(start, next === -1 ? content.length : next);
};

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

/** Added internal links must resolve, including their heading when present. */
const expectLinksResolve = (content: string, fromFile: string) => {
  const links = [...content.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)].map((match) => match[1]);
  expect(links.length, `${fromFile}: no internal links in the section`).toBeGreaterThan(0);
  for (const target of links) {
    if (/^(?:https?:|mailto:)/i.test(target)) continue;
    const hash = target.indexOf('#');
    const pathPart = hash === -1 ? target : target.slice(0, hash);
    const anchor = hash === -1 ? '' : target.slice(hash + 1);
    const resolved =
      pathPart === '' ? resolve(root, fromFile) : resolve(dirname(resolve(root, fromFile)), pathPart);
    expect(existsSync(resolved), `${fromFile}: ${target}`).toBe(true);
    if (anchor) {
      const headings = readFileSync(resolved, 'utf8')
        .split('\n')
        .map((line) => /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line)?.[1])
        .filter((value): value is string => Boolean(value))
        .map(slugify);
      expect(headings, `${fromFile}: ${target}`).toContain(anchor);
    }
  }
};

// The four seams: the two README surfaces, the README build switch, and the
// deployment verification surface. Each is a public documentation boundary.
describe('documented toolchain and build targets', () => {
  it('states Node 24.24.0 and pnpm 12.29.0 in the prerequisites', () => {
    const prerequisites = section(readme, 'Prérequis');
    expect(prerequisites).toContain(`Node.js ${NODE_VERSION}`);
    expect(prerequisites).toContain(`pnpm ${PNPM_VERSION}`);
  });

  it('describes the stack on Astro 7 with both build adapters', () => {
    const stack = section(readme, 'Stack technique');
    expect(stack).toContain(`Astro ${ASTRO_VERSION}`);
    expect(stack).toContain('@astrojs/node');
    expect(stack).toContain('@astrojs/vercel');
  });

  it('documents the ASTRO_ADAPTER switch and its two targets in the README', () => {
    const builds = section(readme, 'Cibles de build');
    expect(builds).toContain(ADAPTER_ENV_VAR);
    expect(builds).toContain(`${ADAPTER_ENV_VAR}=vercel`);
    expect(builds).toMatch(/standalone/);
    expect(builds).toMatch(/Vercel/);
    expectLinksResolve(builds, 'README.md');
  });

  it('lists both verified build commands in the deployment verification', () => {
    const builds = section(verification, 'Cibles de build');
    expect(builds).toContain('pnpm build');
    expect(builds).toContain(`${ADAPTER_ENV_VAR}=vercel pnpm build`);
    expect(builds).toContain('node scripts/prod-smoke.mjs');
    expect(builds).not.toContain('TODO');
    expectLinksResolve(builds, 'docs/deployment/verification.md');
  });
});
