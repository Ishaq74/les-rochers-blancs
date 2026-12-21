import { afterEach, describe, expect, it, vi } from 'vitest';

const originalAdapter = process.env.ASTRO_ADAPTER;

// The config is the public boundary: importing it and reading the resolved
// `adapter` is what a build actually consumes. No config internals are touched.
const loadConfig = async () => {
  vi.resetModules();
  const module = await import('../../astro.config.mjs');
  return module.default as { adapter?: { name?: string }; outDir?: string };
};

afterEach(() => {
  if (originalAdapter === undefined) delete process.env.ASTRO_ADAPTER;
  else process.env.ASTRO_ADAPTER = originalAdapter;
  vi.resetModules();
});

describe('build adapter selection', () => {
  it('builds with the standalone Node adapter by default', async () => {
    delete process.env.ASTRO_ADAPTER;

    const config = await loadConfig();

    expect(config.adapter?.name).toBe('@astrojs/node');
    expect(config.outDir).toBe('dist');
  }, 30_000);

  it('builds with the Vercel adapter when ASTRO_ADAPTER=vercel', async () => {
    process.env.ASTRO_ADAPTER = 'vercel';

    const config = await loadConfig();

    expect(config.adapter?.name).toBe('@astrojs/vercel');
    expect(config.outDir).toBe('dist-vercel');
  }, 30_000);
});
