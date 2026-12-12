import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import { settingsCapabilities, settingsCapabilityProviders, settingsImplementation } from '@/modules/settings/capabilities';
import { settingsExports, settingsModule, settingsPresentations } from '@/modules/settings/module';

describe('Settings module boundaries', () => {
  it('declares its identity and derives capabilities from its implementation', () => {
    expect(settingsModule.id).toBe('settings');
    expect(settingsModule.entity).toBe('site_setting');
    expect(settingsModule.capabilities).toEqual(settingsCapabilities);
    expect(settingsCapabilities).toMatchObject({
      content: false,
      localization: false,
      media: false,
      seo: false,
      taxonomy: false,
      publication: false,
      comments: false,
      moderation: false,
      cache: true,
      search: false,
    });
  });

  it('has a concrete provider for every enabled capability and none for disabled ones', () => {
    expect(() => assertModuleCapabilityProviders(settingsModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = settingsCapabilityProviders[capability];
      expect(settingsCapabilities[capability]).toBe(Boolean(provider && provider in settingsImplementation));
    }
  });

  it('declares no presentation variants without a component', () => {
    expect(settingsPresentations).toEqual({ card: [], list: [], single: [], ui: [] });
  });

  it('does not hand-write capability flags in the module contract', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/modules/settings/module.ts'), 'utf8');
    expect(source).not.toContain('defineModuleCapabilities');
    expect(source).not.toMatch(/\bcapabilities\s*:/);
    expect(settingsExports.actions).toBe(settingsImplementation.actions);
  });
});
