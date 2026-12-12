import { describe, expect, it } from 'vitest';
import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModuleCapabilityProviders,
  defineModulePresentations,
  deriveModuleCapabilities,
  type ModuleDefinition,
} from '@/core/modules';

const providers = defineModuleCapabilityProviders({
  content: 'actions',
  localization: 'catalogue',
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: 'freshness',
  search: undefined,
});

const presentations = defineModulePresentations({ card: [], list: [], single: [], ui: [] });

function buildModule(implementation: Record<string, unknown>): ModuleDefinition {
  return defineModule({
    id: 'sample',
    entity: 'sample_entity',
    capabilityProviders: providers,
    implementation,
    presentations,
  });
}

describe('Module contract', () => {
  it('derives capabilities only from provider keys present in the implementation', () => {
    const module = buildModule({ actions: {}, catalogue: {}, freshness: {} });
    expect(module.capabilities).toMatchObject({ content: true, localization: true, cache: true, media: false });

    const partial = buildModule({ actions: {} });
    expect(partial.capabilities).toMatchObject({ content: true, localization: false, cache: false });
  });

  it('rejects a declared provider missing from the implementation', () => {
    const module = buildModule({ actions: {}, catalogue: {} });
    expect(() => assertModuleCapabilityProviders(module)).toThrow(
      'Module sample declares cache provider "freshness" missing from its implementation',
    );
  });

  it('accepts a module whose implementation covers every declared provider', () => {
    expect(() => assertModuleCapabilityProviders(buildModule({ actions: {}, catalogue: {}, freshness: {} })))
      .not.toThrow();
  });

  it('exposes an explicit derivation helper for standalone capability maps', () => {
    expect(deriveModuleCapabilities(providers, { actions: {} })).toMatchObject({
      content: true,
      localization: false,
      cache: false,
    });
  });
});
