import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));
vi.mock('@/modules/account/components', () => ({ AccountOverview: () => null }));

import { assertModuleCapabilityProviders, MODULE_CAPABILITIES } from '@/core/modules';
import {
  AccountDocumentError,
  accountCapabilities,
  accountCapabilityProviders,
  accountDocumentAccesses,
  accountExports,
  accountLoaders,
  accountModule,
  accountPresentations,
  createAccountDocuments,
  createAccountLoaders,
} from '@/modules/account';
import { accountImplementation } from '@/modules/account/capabilities';
import { AccountOverview } from '@/modules/account/components';

describe('Account module boundaries', () => {
  it('déclare son identité et dérive ses capacités de son implémentation', () => {
    expect(accountModule.id).toBe('account');
    expect(accountModule.entity).toBe('account');
    expect(accountModule.capabilities).toEqual(accountCapabilities);
    expect(() => assertModuleCapabilityProviders(accountModule)).not.toThrow();
    for (const capability of MODULE_CAPABILITIES) {
      const provider = accountCapabilityProviders[capability];
      expect(accountCapabilities[capability]).toBe(Boolean(provider && provider in accountImplementation));
    }
  });

  it('expose sa seam publique : barrel, chargeurs et présentation', () => {
    expect(accountPresentations).toEqual({ card: [], list: [], single: [], ui: ['account-overview'] });
    expect(accountExports.loaders).toBe(accountImplementation.loaders);
    expect(accountExports.loaders).toBe(accountLoaders);
    expect(typeof accountLoaders.overview).toBe('function');
    expect(typeof accountLoaders.resolveCustomer).toBe('function');
    expect(typeof accountLoaders.recordDocumentAccess).toBe('function');
    expect(typeof createAccountLoaders).toBe('function');
    expect(typeof createAccountDocuments).toBe('function');
    expect(typeof AccountDocumentError).toBe('function');
    expect(accountDocumentAccesses).toBeDefined();
    expect(AccountOverview).toBeDefined();
  });
});
