export const MODULE_CAPABILITIES = [
  'content',
  'localization',
  'media',
  'seo',
  'taxonomy',
  'publication',
  'comments',
  'moderation',
  'cache',
  'search',
] as const;

export type ModuleCapability = (typeof MODULE_CAPABILITIES)[number];

export type ModuleCapabilities = Record<ModuleCapability, boolean>;
export type ModuleCapabilityProviders = Record<ModuleCapability, string | undefined>;
export type ModulePresentations = {
  readonly card: readonly string[];
  readonly list: readonly string[];
  readonly single: readonly string[];
  readonly ui: readonly string[];
};

export interface ModuleDefinition {
  readonly id: string;
  readonly entity: string;
  readonly capabilities: Readonly<ModuleCapabilities>;
  readonly capabilityProviders: Readonly<ModuleCapabilityProviders>;
  readonly presentations: Readonly<ModulePresentations>;
}

export interface ModuleDefinitionBase {
  readonly id: string;
  readonly entity: string;
  readonly capabilityProviders: ModuleCapabilityProviders;
  readonly presentations: ModulePresentations;
}

/**
 * Une capacité est active exactement quand le module fournit une implémentation
 * concrète. Les drapeaux ne sont plus une seconde source de vérité à maintenir.
 */
export function deriveModuleCapabilities(
  providers: Readonly<ModuleCapabilityProviders>,
): Readonly<ModuleCapabilities> {
  const capabilities = {} as ModuleCapabilities;
  for (const capability of MODULE_CAPABILITIES) {
    capabilities[capability] = Boolean(providers[capability]);
  }
  return capabilities;
}

export function defineModuleCapabilities<T extends ModuleCapabilities>(capabilities: T): Readonly<T> {
  return capabilities;
}

export function defineModuleCapabilityProviders<T extends ModuleCapabilityProviders>(
  providers: T,
): Readonly<T> {
  return providers;
}

export function defineModulePresentations<T extends ModulePresentations>(presentations: T): Readonly<T> {
  return presentations;
}

/** Le contrat d'un module dérive ses capacités de ses fournisseurs réels. */
export function defineModule<T extends ModuleDefinitionBase>(definition: T): ModuleDefinition & T {
  return {
    ...definition,
    capabilities: deriveModuleCapabilities(definition.capabilityProviders),
  };
}

export function assertModuleCapabilityProviders(module: ModuleDefinition): void {
  for (const capability of Object.keys(module.capabilities) as ModuleCapability[]) {
    if (module.capabilities[capability] && !module.capabilityProviders[capability]) {
      throw new Error(`Module ${module.id} enables ${capability} without a concrete provider`);
    }
  }
}
