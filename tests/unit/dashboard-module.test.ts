import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import { dashboardCapabilities, dashboardCapabilityProviders, dashboardImplementation } from '@/modules/dashboard/capabilities';
import { dashboardExports, dashboardModule, dashboardPresentations } from '@/modules/dashboard/module';

describe('Dashboard module boundaries', () => {
  it('declares its identity and derives capabilities from its implementation', () => {
    expect(dashboardModule.id).toBe('dashboard');
    expect(dashboardModule.entity).toBe('dashboard_stat');
    expect(dashboardModule.capabilities).toEqual(dashboardCapabilities);
    expect(Object.values(dashboardCapabilities)).toEqual(MODULE_CAPABILITIES.map(() => false));
  });

  it('has a concrete provider for every enabled capability and none for disabled ones', () => {
    expect(() => assertModuleCapabilityProviders(dashboardModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = dashboardCapabilityProviders[capability];
      expect(provider).toBeUndefined();
      expect(dashboardCapabilities[capability]).toBe(Boolean(provider && provider in dashboardImplementation));
    }
  });

  it('declares no presentation variants without a component', () => {
    expect(dashboardPresentations).toEqual({ card: [], list: [], single: [], ui: [] });
  });

  it('does not hand-write capability flags in the module contract', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/modules/dashboard/module.ts'), 'utf8');
    expect(source).not.toContain('defineModuleCapabilities');
    expect(source).not.toMatch(/\bcapabilities\s*:/);
    expect(dashboardExports.actions).toBe(dashboardImplementation.actions);
  });
});
