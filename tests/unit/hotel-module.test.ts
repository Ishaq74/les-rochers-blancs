import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import { hotelCapabilities, hotelCapabilityProviders, hotelImplementation } from '@/modules/hotel/capabilities';
import { hotelExports, hotelModule, hotelPresentations } from '@/modules/hotel/module';

describe('Hotel module boundaries', () => {
  it('declares its identity and derives capabilities from its implementation', () => {
    expect(hotelModule.id).toBe('hotel');
    expect(hotelModule.entity).toBe('room');
    expect(hotelModule.capabilities).toEqual(hotelCapabilities);
    expect(hotelCapabilities).toMatchObject({
      content: true,
      localization: true,
      media: true,
      seo: false,
      taxonomy: false,
      publication: false,
      comments: false,
      moderation: false,
      cache: true,
      search: true,
    });
  });

  it('has a concrete provider for every enabled capability and none for disabled ones', () => {
    expect(() => assertModuleCapabilityProviders(hotelModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = hotelCapabilityProviders[capability];
      expect(hotelCapabilities[capability]).toBe(Boolean(provider && provider in hotelImplementation));
    }
  });

  it('declares no presentation variants without a component', () => {
    expect(hotelPresentations).toEqual({ card: [], list: [], single: [], ui: [] });
  });

  it('does not hand-write capability flags in the module contract', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/modules/hotel/module.ts'), 'utf8');
    expect(source).not.toContain('defineModuleCapabilities');
    expect(source).not.toMatch(/\bcapabilities\s*:/);
    expect(hotelExports.actions).toBe(hotelImplementation.actions);
    expect(hotelExports.loaders).toBe(hotelImplementation.loaders);
  });
});
