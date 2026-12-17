import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (relative: string) => readFileSync(resolve(process.cwd(), relative), 'utf8');

// Independent source of truth: the versions agreed in tickets #74 and #75.
const NODE_VERSION = '24.24.0';
const PNPM_VERSION = '12.29.0';
const NODE_RANGE = '>=22.23.4 <25';

const packageJson = JSON.parse(read('package.json')) as {
  packageManager?: string;
  engines?: { node?: string };
};

describe('toolchain pins', () => {
  it('declares pnpm 12.29.0 as the repository package manager', () => {
    expect(packageJson.packageManager).toBe(`pnpm@${PNPM_VERSION}`);
  });

  it('declares a Node range with an explicit upper bound', () => {
    const range = packageJson.engines?.node;
    expect(range).toBe(NODE_RANGE);
    expect(range).toMatch(/<\s*\d/);
  });

  it('records 24.24.0 in the repository version file', () => {
    expect(existsSync(resolve(process.cwd(), '.nvmrc'))).toBe(true);
    expect(read('.nvmrc').trim()).toBe(NODE_VERSION);
  });

  it('pins Node 24.24.0 in every Dockerfile stage', () => {
    const stages = read('Dockerfile').match(/^FROM node:\S+/gm) ?? [];
    expect(stages).toHaveLength(3);
    for (const stage of stages) expect(stage).toBe(`FROM node:${NODE_VERSION}-alpine`);
  });

  it('pins Node 24.24.0 in CI', () => {
    expect(read('.github/workflows/check.yml')).toMatch(/node-version:\s*['"]?24\.24\.0['"]?/);
  });

  it('activates only pnpm 12.29.0 in containers and CI', () => {
    for (const file of ['Dockerfile', '.github/workflows/check.yml']) {
      const lines = read(file).match(/corepack prepare pnpm@\S+ --activate/g) ?? [];
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(line).toBe(`corepack prepare pnpm@${PNPM_VERSION} --activate`);
    }
  });

  it('documents Node 24.24.0 as the prerequisite', () => {
    expect(read('README.md')).toMatch(/Node\.js 24\.24\.0/);
  });
});
