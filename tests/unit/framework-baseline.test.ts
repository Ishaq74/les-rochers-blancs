import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (relative: string) => readFileSync(resolve(process.cwd(), relative), 'utf8');

// Independent source of truth: the latest compatible versions agreed in tickets #76 and #80.
const FRAMEWORK_VERSIONS = {
  astro: '^7.5.2',
  '@astrojs/node': '^11.2.1',
  '@astrojs/sitemap': '^3.7.8',
  '@astrojs/vercel': '^12.0.2',
  'astro-icon': '^1.2.0',
} as const;

const packageJson = JSON.parse(read('package.json')) as {
  dependencies?: Record<string, string>;
};

describe('framework baseline', () => {
  it('declares the latest compatible Astro framework and integrations', () => {
    for (const [name, version] of Object.entries(FRAMEWORK_VERSIONS)) {
      expect(packageJson.dependencies?.[name], name).toBe(version);
    }
  });

  it('sets compressHTML explicitly to preserve the current rendering', () => {
    expect(read('astro.config.mjs')).toMatch(/compressHTML:\s*true\b/);
  });

  it('leaves the bundler version to Astro instead of overriding it', () => {
    expect(read('pnpm-workspace.yaml')).not.toMatch(/^\s*vite:/m);
  });
});
