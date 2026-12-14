import type { Locale } from '@/core/i18n';
import { buildLegalSections, type LegalSectionsView } from './domain';

/** Seam d'accès au CMS : `getCmsContent()` est injecté par le module de contenu. */
export type LegalCmsSource = () => Promise<Map<string, string>>;

export function createLegalLoaders(getCms: LegalCmsSource) {
  return {
    async legalSections(locale: Locale): Promise<LegalSectionsView> {
      let cms = new Map<string, string>();
      try {
        cms = await getCms();
      } catch {
        // CMS indisponible : on sert intégralement le catalogue i18n.
      }
      try {
        return buildLegalSections(cms, locale);
      } catch {
        return { eyebrow: '', heading: '', sections: [] };
      }
    },
  };
}

export type LegalLoaders = ReturnType<typeof createLegalLoaders>;
