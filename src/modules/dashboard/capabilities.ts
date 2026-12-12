import {
  defineModuleCapabilityProviders,
  deriveModuleCapabilities,
  type ModuleImplementation,
} from '@/core/modules';
import { dashboardActions } from './actions';

export const dashboardImplementation = {
  actions: dashboardActions,
} as const satisfies ModuleImplementation;

export const dashboardCapabilityProviders = defineModuleCapabilityProviders({
  content: undefined,
  localization: undefined,
  media: undefined,
  seo: undefined,
  taxonomy: undefined,
  publication: undefined,
  comments: undefined,
  moderation: undefined,
  cache: undefined,
  search: undefined,
});

export const dashboardCapabilities = deriveModuleCapabilities(
  dashboardCapabilityProviders,
  dashboardImplementation,
);
