import type { Locale } from '@/core/i18n';
import { buildLegalSections, type LegalSectionsView } from './domain';

/** Seam d'accès au CMS : `getCmsContent()` est injecté par le module de contenu. */
export type LegalCmsSource = () => Promise<Map<string, string>>;
/** Seam d'accès aux réglages : `getSiteSettings()` est injecté par le module de contenu. */
export type LegalSettingsSource = () => Promise<ReadonlyMap<string, string>>;

export function createLegalLoaders(getCms: LegalCmsSource, getSite?: LegalSettingsSource) {
  return {
    async legalSections(locale: Locale): Promise<LegalSectionsView> {
      let cms = new Map<string, string>();
      try {
        cms = await getCms();
      } catch {
        // CMS indisponible : on sert intégralement le catalogue i18n.
      }
      let settings = new Map<string, string>();
      if (getSite) {
        try {
          settings = new Map(await getSite());
        } catch {
          // Ne pas journaliser l'erreur brute : elle peut contenir des identifiants de connexion.
          console.warn('[legal] Site settings unavailable; unresolved setting tokens will be omitted.');
        }
      }
      try {
        return buildLegalSections(cms, locale, settings);
      } catch {
        return { eyebrow: '', heading: '', sections: [] };
      }
    },
  };
}

export type LegalLoaders = ReturnType<typeof createLegalLoaders>;
