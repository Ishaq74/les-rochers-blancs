import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tsxCli = path.join(repoRoot, 'node_modules/tsx/dist/cli.mjs');
const guardScript = path.join(repoRoot, 'scripts/check-module-contracts.ts');
const temporaryRoots: string[] = [];

function writeFixture(root: string, relativePath: string, source = ''): void {
  const fullPath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, source);
}

function createFixture(options: {
  registryAction: string;
  moduleSource?: string;
}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'module-contract-'));
  temporaryRoots.push(root);
  writeFixture(root, 'src/actions/index.ts', `export const server = {\n  ${options.registryAction}\n};\n`);
  writeFixture(root, 'src/modules/demo/module.ts', options.moduleSource ?? `
    export const demoPresentations = defineModulePresentations({
      card: [], list: [], single: [], ui: [],
    });
  `);
  writeFixture(root, 'src/modules/demo/actions/index.ts',
    'export const demoActions = {\n  liveAction: defineAction({}),\n};\n');
  writeFixture(root, 'src/pages/admin/.gitkeep');
  writeFixture(root, 'tests/demo-module.test.ts');
  return root;
}

function runGuard(root: string) {
  const result = spawnSync(process.execPath, [tsxCli, guardScript], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
    timeout: 20_000,
  });
  expect(result.error).toBeUndefined();
  return result;
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

describe('check-module-contracts source-of-truth guards', () => {
  it('interdit seulement les actions encore déclarées par les barrels de module', () => {
    const root = createFixture({
      registryAction: 'liveAction: defineAction({}),\n  retiredAction: defineAction({}),',
    });

    const result = runGuard(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('liveAction is still defined in src/actions/index.ts');
    expect(result.stderr).not.toContain('retiredAction is still defined');
  }, 30_000);

  it('ignore les capacités internes non déclarées sans exiger un commentaire de retrait', () => {
    const root = createFixture({
      registryAction: 'liveAction: demoActions.liveAction,',
      moduleSource: `
        export const demoPresentations = defineModulePresentations({
          card: ['default'], list: [], single: [], ui: [],
        });
      `,
    });
    writeFixture(root, 'src/modules/demo/components/index.ts',
      "export { default as DemoCard } from './DemoCard.astro';\n");
    writeFixture(root, 'src/modules/demo/components/DemoCard.astro', `
      ---
      export type DemoCardVariant = 'default' | 'internal';
      ---
      <article></article>
    `);

    const result = runGuard(root);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('module contracts: OK');
  }, 30_000);

  it("n'autorise pas une variante sans rendu sur la foi d'un commentaire", () => {
    const root = createFixture({
      registryAction: 'liveAction: demoActions.liveAction,',
      moduleSource: `
        // La variante 'phantom' n'a aucun appelant et a été retirée.
        export const demoPresentations = defineModulePresentations({
          card: ['phantom'], list: [], single: [], ui: [],
        });
      `,
    });
    writeFixture(root, 'src/modules/demo/components/index.ts',
      "export { default as DemoCard } from './DemoCard.astro';\n");
    writeFixture(root, 'src/modules/demo/components/DemoCard.astro', '<article></article>\n');

    const result = runGuard(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('la variante "phantom" déclarée n\'a aucun rendu');
  }, 30_000);
});
