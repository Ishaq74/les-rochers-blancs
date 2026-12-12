// Lance `astro check` sans ANSI : les diagnostics sont plus faciles à lire
// dans les logs d'agent et dans la CI, sur tous les systèmes.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const child = spawn('astro check', process.argv.slice(2), {
  cwd: root,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
});

child.on('error', (error) => {
  console.error(error);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
