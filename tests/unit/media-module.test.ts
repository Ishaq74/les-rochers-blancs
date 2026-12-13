import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import { mediaCapabilities, mediaCapabilityProviders, mediaImplementation } from '@/modules/media/capabilities';
import { mediaExports, mediaModule, mediaPresentations } from '@/modules/media/module';

describe('Media module boundaries', () => {
  it('declares its identity and derives capabilities from its implementation', () => {
    expect(mediaModule.id).toBe('media');
    expect(mediaModule.entity).toBe('media');
    expect(mediaModule.capabilities).toEqual(mediaCapabilities);
    expect(mediaCapabilities).toMatchObject({
      content: false,
      localization: false,
      media: true,
      seo: false,
      taxonomy: false,
      publication: false,
      comments: false,
      moderation: false,
      cache: false,
      search: true,
    });
  });

  it('has a concrete provider for every enabled capability and none for disabled ones', () => {
    expect(() => assertModuleCapabilityProviders(mediaModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = mediaCapabilityProviders[capability];
      expect(mediaCapabilities[capability]).toBe(Boolean(provider && provider in mediaImplementation));
    }
  });

  it('declares no presentation variants without a component', () => {
    expect(mediaPresentations).toEqual({ card: [], list: [], single: [], ui: [] });
  });

  it('does not hand-write capability flags in the module contract', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/modules/media/module.ts'), 'utf8');
    expect(source).not.toContain('defineModuleCapabilities');
    expect(source).not.toMatch(/\bcapabilities\s*:/);
    expect(mediaExports.actions).toBe(mediaImplementation.actions);
    expect(mediaExports.loaders).toBe(mediaImplementation.loaders);
  });
});
