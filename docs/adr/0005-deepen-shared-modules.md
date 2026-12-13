# Approfondir les modules partagés

Suite à la revue d'architecture, six approfondissements sont adoptés :

1. **PublicRead** possède le pipeline de lecture publique complet (locale, fallback, recherche littérale, pagination, total). La recherche SQL préfiltrée du **Post** et le filtre en mémoire du **Service** sont deux adapters derrière ce seam — deux adapters rendent le seam réel.
2. Le registre d'actions est un adapter d'enregistrement : les actions orphelines (hôtel, restaurant, médias, contact, réglages, tableau de bord, pages CMS) appartiennent désormais à leur module, avec une seule implémentation partagée de l'upsert traduit.
3. La résolution du **Mode de vue** a un seul propriétaire. Les kinds admin, leurs clés `localStorage` et les helpers de bascule ont été retirés avec les bascules admin lorsque les listes d'administration sont passées en tableaux rendus côté serveur ; seules les présentations publiques restent déclarées, avec les cookies, clés et valeurs de l'ADR 0003.
4. Le module SEO possède canonical, hreflang, identité de l'organisation et l'enveloppe JSON-LD ; les builders de domaine ne fournissent que leurs champs. Aucun appelant ne peut passer d'origine : `PublicOrigin` garde son propriétaire unique (ADR 0001).
5. Les capacités sont dérivées de la carte d'implémentation réelle de chaque module : un **Post**/**Service** ne se déclare plus deux fois, et un provider absent fait échouer le contrat au lieu de désactiver silencieusement la capacité.
6. Le Mode lecture partage un seul shell ; le contenu de domaine reste dans son module.

**Considered Options** : garder les helpers purs éparpillés (rejeté : pas de locality, seam hypothétique) ; créer un registre générique de présentations (rejeté : ADR 0003, les présentations restent dans leur module) ; déplacer le contenu du Mode lecture dans le shell partagé (rejeté : le domaine reste local aux modules).
