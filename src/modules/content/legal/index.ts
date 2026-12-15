export {
  LEGAL_PAGE_SLUG,
  LEGAL_SECTION_KEYS,
  buildLegalSections,
  legalFallbackView,
  parseLegalItems,
  type LegalItem,
  type LegalSection,
  type LegalSectionKey,
  type LegalSectionsView,
} from './domain';
export { createLegalLoaders, type LegalCmsSource, type LegalLoaders, type LegalSettingsSource } from './loaders';
export {
  LEGAL_TEMPLATE_KEYS,
  LEGAL_TEMPLATE_VARS,
  interpolateLegalText,
  legalTokenState,
  previewLegalText,
  type LegalPreviewSegment,
  type LegalTemplateVar,
  type LegalTemplateVarGroup,
  type LegalTokenState,
} from './template-vars';
