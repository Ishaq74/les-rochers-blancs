# Arborescence cible : un concept, un propriétaire

L'arborescence de `src` avait accumulé six douleurs de propriété : des présentations de domaine dans `src/components/sections`, un `Tableau d'administration` dont le modèle vivait dans les pages, quatre vocabulaires pour le concept admin, des wrappers de présentation sans décision, deux présentations admin pour un seul **Gallery**, et deux sources d'ordre parallèles.

Nous adoptons le pattern décrit dans `docs/architecture/target-structure.md` : un concept a un propriétaire et un seam. Les contrats partagés vivent dans `src/core` ; chaque domaine possède ses actions, loaders, i18n, SEO, descripteur admin et présentations sous `src/modules/<domain>/` ; `src/components/starwind` reste les primitives neutres ; `src/components/engagement` ne contient que des coquilles neutres ; les pages sont des adaptateurs ; `src/actions/index.ts` est un registre sans implémentation.

La migration est évolutive en six phases expand–contract, chaque phase gardant `pnpm check` vert. Aucun big-bang, aucun DSL admin générique, aucun nouveau propriétaire de `PublicOrigin` (ADR 0001). Le registre de la dernière phase ne possède que l'ordre, pas le comportement.

**Considered Options** : laisser les présentations dans `src/components` et les relier aux loaders (rejeté : le propriétaire reste absent et le SQL fuit) ; big-bang tous les modules d'un coup (rejeté : aucune phase vert intermédiaire) ; registre générique de ressources admin (rejeté : ADR 0005, la machine serait plus complexe que les domaines qu'elle sert).
