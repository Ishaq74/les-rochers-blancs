import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('manifest dependency contracts', () => {
  it('conserve OpenTelemetry comme peer requis et documente cette raison', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'),
    ) as { dependencies?: Record<string, string>; '//'?: string };

    expect(manifest.dependencies?.['@opentelemetry/api']).toBeTruthy();
    expect(manifest['//']).toContain('@opentelemetry/api');
    expect(manifest['//']).toMatch(/\bpeer\b/);
    for (const dependent of ['astro', 'drizzle-orm', 'better-auth']) {
      expect(manifest['//']).toContain(dependent);
    }
  });
});
