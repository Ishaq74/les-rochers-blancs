import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import { restaurantCapabilities, restaurantCapabilityProviders, restaurantImplementation } from '@/modules/restaurant/capabilities';
import { restaurantExports, restaurantModule, restaurantPresentations } from '@/modules/restaurant/module';

describe('Restaurant module boundaries', () => {
  it('declares its identity and derives capabilities from its implementation', () => {
    expect(restaurantModule.id).toBe('restaurant');
    expect(restaurantModule.entity).toBe('restaurant_menu');
    expect(restaurantModule.capabilities).toEqual(restaurantCapabilities);
    expect(restaurantCapabilities).toMatchObject({
      content: true,
      localization: true,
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
    expect(() => assertModuleCapabilityProviders(restaurantModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = restaurantCapabilityProviders[capability];
      expect(restaurantCapabilities[capability]).toBe(Boolean(provider && provider in restaurantImplementation));
    }
  });

  it('declares no presentation variants without a component', () => {
    expect(restaurantPresentations).toEqual({ card: [], list: [], single: [], ui: [] });
  });

  it('does not hand-write capability flags in the module contract', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/modules/restaurant/module.ts'), 'utf8');
    expect(source).not.toContain('defineModuleCapabilities');
    expect(source).not.toMatch(/\bcapabilities\s*:/);
    expect(restaurantExports.actions).toBe(restaurantImplementation.actions);
    expect(restaurantExports.loaders).toBe(restaurantImplementation.loaders);
  });
});
