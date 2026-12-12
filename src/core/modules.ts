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
/** Nom d'une clé réellement présente dans `implementation`. */
export type ModuleCapabilityProviders = Record<ModuleCapability, string | undefined>;
/** Implémentations concrètes exportées par le module (actions, loaders, seo, …). */
export type ModuleImplementation = Readonly<Record<string, unknown>>;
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
  readonly implementation: ModuleImplementation;
  readonly presentations: Readonly<ModulePresentations>;
}

export interface ModuleDefinitionBase {
  readonly id: string;
  readonly entity: string;
  readonly capabilityProviders: ModuleCapabilityProviders;
  readonly implementation: ModuleImplementation;
  readonly presentations: ModulePresentations;
}

/**
 * Une capacité est active exactement quand le fournisseur déclaré existe
 * réellement dans l'implémentation du module. Les drapeaux ne sont plus une
 * seconde source de vérité à maintenir.
 */
export function deriveModuleCapabilities(
  providers: Readonly<ModuleCapabilityProviders>,
  implementation: ModuleImplementation,
): Readonly<ModuleCapabilities> {
  const capabilities = {} as ModuleCapabilities;
  for (const capability of MODULE_CAPABILITIES) {
    const provider = providers[capability];
    capabilities[capability] = Boolean(provider && implementation[provider]);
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

/** Le contrat d'un module dérive ses capacités de son implémentation réelle. */
export function defineModule<T extends ModuleDefinitionBase>(definition: T): ModuleDefinition & T {
  return {
    ...definition,
    capabilities: deriveModuleCapabilities(definition.capabilityProviders, definition.implementation),
  };
}

/** Échoue quand un fournisseur déclaré ne correspond à aucune implémentation. */
export function assertModuleCapabilityProviders(module: ModuleDefinition): void {
  for (const capability of MODULE_CAPABILITIES) {
    const provider = module.capabilityProviders[capability];
    if (provider && !(provider in module.implementation)) {
      throw new Error(
        `Module ${module.id} declares ${capability} provider "${provider}" missing from its implementation`,
      );
    }
  }
}
