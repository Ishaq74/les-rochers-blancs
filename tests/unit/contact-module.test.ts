import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import { contactCapabilities, contactCapabilityProviders, contactImplementation } from '@/modules/contact/capabilities';
import { contactExports, contactModule, contactPresentations } from '@/modules/contact/module';

describe('Contact module boundaries', () => {
  it('declares its identity and derives capabilities from its implementation', () => {
    expect(contactModule.id).toBe('contact');
    expect(contactModule.entity).toBe('contact_message');
    expect(contactModule.capabilities).toEqual(contactCapabilities);
    expect(contactCapabilities).toMatchObject({
      content: false,
      localization: true,
      media: false,
      seo: false,
      taxonomy: false,
      publication: false,
      comments: false,
      moderation: false,
      cache: false,
      search: false,
    });
  });

  it('has a concrete provider for every enabled capability and none for disabled ones', () => {
    expect(() => assertModuleCapabilityProviders(contactModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = contactCapabilityProviders[capability];
      expect(contactCapabilities[capability]).toBe(Boolean(provider && provider in contactImplementation));
    }
  });

  it('declares no presentation variants without a component', () => {
    expect(contactPresentations).toEqual({ card: [], list: [], single: [], ui: [] });
  });

  it('does not hand-write capability flags in the module contract', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/modules/contact/module.ts'), 'utf8');
    expect(source).not.toContain('defineModuleCapabilities');
    expect(source).not.toMatch(/\bcapabilities\s*:/);
    expect(contactExports.actions).toBe(contactImplementation.actions);
  });
});
