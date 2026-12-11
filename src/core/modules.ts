export type ModuleCapability =
  | 'content'
  | 'localization'
  | 'media'
  | 'seo'
  | 'taxonomy'
  | 'publication'
  | 'comments'
  | 'moderation'
  | 'cache'
  | 'search'
  | 'revisions'
  | 'locks'
  | 'notifications'
  | 'audit';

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

export function assertModuleCapabilityProviders(module: ModuleDefinition): void {
  for (const capability of Object.keys(module.capabilities) as ModuleCapability[]) {
    if (module.capabilities[capability] && !module.capabilityProviders[capability]) {
      throw new Error(`Module ${module.id} enables ${capability} without a concrete provider`);
    }
  }
}
