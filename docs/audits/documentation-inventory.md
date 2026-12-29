# Audit de l'inventaire documentaire

- Date de l'inventaire : 29 décembre 2026.
- Référence Git inspectée : `main`, commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`.
- Périmètre : les 60 fichiers Markdown sous `docs/`.
- Méthode : inventaire Git récursif, lecture ciblée du cluster déploiement, des index, des guides de plateforme, du README racine, de `package.json` et du script `scripts/check-ops-docs.ts`. Les documents de recherche volumineux et certaines références spécialisées nécessitent encore une revue de fond avant toute fusion ou suppression.
- Statut : audit structurel initial, pas certification technique des procédures.

## Synthèse

| Zone | Fichiers | Décision |
|---|---:|---|
| `docs/adr/` | 10 | Conserver les décisions à leur emplacement. Vérifier les liens et leur statut, sans réécrire l'historique. |
| `docs/agents/` | 3 | Conserver séparé de la documentation utilisateur. |
| `docs/architecture/` | 1 | Conserver ; actualiser la structure cible après comparaison avec l'arborescence réelle. |
| `docs/deployment/` | 6 | Garder comme espace canonique de déploiement ; remplacer l'entrée Render-centrée et séparer installation, mise à jour et reconstruction destructive. |
| `docs/onrender/` | 5 | Intégrer comme références de plateforme sous le parcours Render ; éviter un second point d'entrée concurrent. |
| `docs/operations/` | 27 | Recentrer sur l'exploitation après installation ; trier les guides, références de variables et commandes. |
| `docs/research/` | 8 | Conserver comme dossier de preuves/recherche, daté et sourcé ; ne pas en faire des procédures utilisateur. |
| **Total** | **60** | Aucun document ne doit être supprimé avant migration des informations et vérification des liens. |

## Matrice de devenir, fichier par fichier

L'action « conserver » signifie conserver le contenu et le rôle général, pas garantir que chaque détail est encore exact. « Revoir » signifie vérifier les faits et les liens avant publication comme référence actuelle.

### Décisions d'architecture — 10 fichiers

| Fichier | Devenir proposé |
|---|---|
| `adr/0001-public-origin-single-owner.md` | Conserver comme décision historique ; vérifier cohérence avec la configuration d'origine actuelle. |
| `adr/0002-review-account-comment-guest.md` | Conserver ; vérifier les liens vers les modules concernés. |
| `adr/0003-presentations-multi-format.md` | Conserver ; vérifier si les formats décrits sont toujours pris en charge. |
| `adr/0004-slug-derived-from-title.md` | Conserver ; vérifier le comportement réel avant toute modification. |
| `adr/0005-deepen-shared-modules.md` | Conserver ; comparer la décision à l'architecture actuelle. |
| `adr/0006-target-directory-structure.md` | Conserver comme décision ; distinguer la structure cible de la structure réellement atteinte. |
| `adr/0007-invoice-immutable-credit-note.md` | Conserver ; décision métier à ne pas fusionner dans un guide opératoire. |
| `adr/0008-facturx-en16931-single-pipeline.md` | Conserver ; vérifier les liens vers la chaîne Factur-X actuelle. |
| `adr/0009-comment-authors-are-accounts.md` | Conserver ; décision métier/technique. |
| `adr/0010-invoice-retention-and-account-isolation.md` | Conserver ; décision sensible à vérifier contre les règles actuelles de rétention. |

### Documentation des agents — 3 fichiers

| Fichier | Devenir proposé |
|---|---|
| `agents/domain.md` | Conserver dans la documentation destinée aux agents. |
| `agents/issue-tracker.md` | Conserver ; vérifier les procédures GitHub et les liens. |
| `agents/triage-labels.md` | Conserver ; vérifier la liste réelle des labels. |

### Architecture — 1 fichier

| Fichier | Devenir proposé |
|---|---|
| `architecture/target-structure.md` | Réviser à partir de l'arborescence actuelle ; marquer explicitement cible, existant et écarts. |

### Déploiement — 6 fichiers

| Fichier | Devenir proposé |
|---|---|
| `deployment/README.md` | Faire de l'index neutre des trois plateformes ; ne pas présenter Render comme unique parcours. |
| `deployment/RENDER-DE-A-Z.md` | Scinder en installation initiale et reconstruction destructive ; garder les étapes de suppression derrière un avertissement explicite et un contrôle de sauvegarde. |
| `deployment/from-zero.md` | Comparer au guide Render complet puis fusionner les informations uniques dans le parcours Render canonique. |
| `deployment/known-limits.md` | Conserver ; classer les limites par plateforme et indiquer les preuves/états de validation. |
| `deployment/pre-prod-audit.md` | Déplacer à terme sous `audits/` avec sa date et son caractère historique ; ne pas le présenter comme audit courant. |
| `deployment/verification.md` | Conserver ; séparer les contrôles CI, les tests locaux et les vérifications réelles sur hébergeur. |

### Références Render — 5 fichiers

| Fichier | Devenir proposé |
|---|---|
| `onrender/README.md` | Remplacer par un index de références Render depuis le parcours `deployment/render/`. |
| `onrender/domains.md` | Conserver comme référence spécialisée Render, après vérification des liens officiels. |
| `onrender/health-checks.md` | Conserver comme référence spécialisée Render ; distinguer comportement plateforme et endpoint applicatif. |
| `onrender/postgres.md` | Conserver comme référence spécialisée Render ; actualiser sauvegardes, rétention, TLS et limites de plan. |
| `onrender/web-service.md` | Conserver comme référence spécialisée Render ; vérifier champs et commandes contre la documentation officielle courante. |

### Exploitation et maintenance — 27 fichiers

| Fichier | Devenir proposé |
|---|---|
| `operations/index.md` | Renommer conceptuellement en index de maintenance ; retirer les parcours de premier déploiement et pointer vers `deployment/`. |
| `operations/learn.md` | Décomposer : concepts communs vers `deployment/shared/`, détails plateforme vers les parcours concernés, opérations vers les guides de maintenance. |
| `operations/redirects.txt` | Conserver temporairement comme inventaire de compatibilité ; vérifier qu'un mécanisme de redirection réel le consomme avant de lui attribuer cet effet. |
| `operations/urls.txt` | Conserver comme registre de liens si le script en dépend ; documenter son format et éviter qu'il devienne une seconde source éditoriale. |
| `operations/guides/appliquer-une-migration.md` | Conserver en maintenance ; préciser prérequis, sauvegarde, environnement et retour arrière. |
| `operations/guides/corriger-en-production.md` | Conserver ; renforcer le diagnostic non destructif et les critères d'escalade. |
| `operations/guides/deployer-sur-render.md` | Fusionner les éléments uniques dans le parcours Render canonique, puis laisser un pointeur de compatibilité si nécessaire. |
| `operations/guides/deployer-sur-vercel.md` | Déplacer à terme vers `deployment/vercel/`; clarifier que le build CI ne valide pas le runtime. |
| `operations/guides/deployer-sur-vps-ionos.md` | Déplacer à terme vers `deployment/vps/`; distinguer Linux générique, IONOS Cloud et VPS grand public. |
| `operations/guides/renseigner-les-mentions-legales.md` | Conserver en maintenance/contenu ; vérifier les obligations et faire valider les éléments juridiques. |
| `operations/guides/sauvegarder-et-restaurer.md` | Conserver ; préciser les types de sauvegarde, la rétention, les tests de restauration et les pertes possibles. |
| `operations/guides/verifier-la-base-render.md` | Conserver comme procédure de diagnostic Render ou fusionner les éléments de vérification dans le guide de maintenance DB ; éviter le doublon avec les références Postgres. |
| `operations/reference/ASTRO_ADAPTER.md` | Garder dans une référence de configuration commune ; vérifier valeurs et sélection réelle dans `astro.config.mjs`. |
| `operations/reference/BETTER_AUTH_SECRET.md` | Garder dans la référence de configuration ; insister sur secret unique, génération sûre et rotation. |
| `operations/reference/DATABASE_URL.md` | Garder dans la référence de configuration ; expliquer formats, TLS et différence entre URL interne/externe selon plateforme. |
| `operations/reference/DB_WAIT_DELAY_MS.md` | Garder dans la référence de configuration ; lier au script qui la lit. |
| `operations/reference/DB_WAIT_MAX_ATTEMPTS.md` | Garder dans la référence de configuration ; lier au script qui la lit. |
| `operations/reference/HOST.md` | Garder dans la référence de configuration ; préciser interface d'écoute et plateforme. |
| `operations/reference/PGSSLMODE.md` | Garder dans la référence de configuration ; expliciter priorité par rapport à `sslmode` dans l'URL. |
| `operations/reference/PORT.md` | Garder dans la référence de configuration ; préciser valeur applicative et port injecté par plateforme. |
| `operations/reference/SITE_URL.md` | Garder dans la référence de configuration ; faire la distinction entre URL canonique publique et URL d'authentification historique. |
| `operations/reference/UPLOADS_DIR.md` | Garder dans la référence de configuration ; documenter persistance, permissions et différences serverless. |
| `operations/reference/pnpm-check-migrations.md` | Garder dans la référence des commandes de développement/CI, pas dans les variables de configuration. |
| `operations/reference/pnpm-db-baseline.md` | Garder dans la référence des commandes DB ; mettre en évidence les préconditions strictes et le refus sur schéma partiel. |
| `operations/reference/pnpm-db-check.md` | Garder dans la référence des commandes DB. |
| `operations/reference/pnpm-db-migrate.md` | Garder dans la référence des commandes DB ; avertir des effets sur le schéma. |
| `operations/reference/pnpm-db-seed.md` | Garder dans la référence des commandes DB ; distinguer données de démonstration et données de production. |
| `operations/reference/pnpm-db-wait.md` | Garder dans la référence des commandes DB ; préciser timeout et comportement d'échec. |
| `operations/reference/pnpm-seed-admin.md` | Garder dans la référence des commandes DB/admin ; préciser le caractère bootstrap et la gestion du secret. |

### Recherche et sources — 8 fichiers

| Fichier | Devenir proposé |
|---|---|
| `research/french-invoicing-compliance.md` | Conserver comme recherche datée ; séparer les conclusions validées des notes exploratoires et actualiser les références réglementaires. |
| `research/legal-identity-sources.md` | Conserver comme registre de sources ; vérifier dates et autorité des sources. |
| `research/reference-repos-astro.md` | Conserver comme recherche technique ; ne pas présenter les dépôts tiers comme garanties de compatibilité. |
| `research/render-health-primary.md` | Conserver comme dossier de sources ; extraire les règles opératoires actuelles dans le guide Render. |
| `research/render-postgres-primary.md` | Conserver comme dossier de sources ; vérifier la fraîcheur des limites de plans et de sauvegarde. |
| `research/render-web-service-primary.md` | Conserver comme dossier de sources ; extraire les étapes utiles sans dupliquer l'intégralité des pages de référence. |
| `research/vercel-primary.md` | Conserver comme dossier de sources ; distinguer documentation plateforme et compatibilité effective de l'application. |
| `research/vps-ionos-primary.md` | Conserver comme dossier de sources ; clarifier le périmètre IONOS Cloud versus VPS grand public. |

## Constats transverses à corriger

1. Trois entrées Render coexistent : `deployment/RENDER-DE-A-Z.md`, `deployment/from-zero.md` et `operations/guides/deployer-sur-render.md`. Elles doivent aboutir à un seul parcours canonique.
2. `deployment/README.md` décrit actuellement la reconstruction Render et renvoie les autres plateformes vers `operations/` : le point d'entrée est donc asymétrique.
3. `operations/index.md` mélange déploiement initial, base Render et maintenance ; son lien « Guides » pointe vers un seul guide Render.
4. Le guide Render complet commence par la suppression de ressources : ce n'est pas une procédure sûre de mise en service standard.
5. Les guides VPS et Vercel sont rangés sous `operations/guides/`, alors qu'il s'agit de déploiement.
6. Les cinq fiches `onrender/` forment une seconde porte d'entrée Render.
7. Le README racine porte lui aussi des instructions de déploiement : il doit orienter vers les guides canoniques et éviter les procédures concurrentes.
8. Le script `check-ops-docs.ts` ne parcourt que `operations/`, `deployment/` et `onrender/`. Il ne contrôle pas les autres sections de `docs/`, ni le README racine. Il contrôle des conventions de liens et de couverture, pas l'exactitude des procédures ni le succès d'un déploiement.
9. Les fichiers `redirects.txt` et `urls.txt` ne prouvent pas à eux seuls qu'une redirection HTTP ou une publication de redirections existe.
10. Les guides IONOS citent des sources IONOS Cloud ; le périmètre du produit doit être explicite.

## Limites de cet audit

Cet inventaire est complet sur le plan des chemins (60/60 fichiers Markdown sous `docs/`). Il ne constitue pas encore une revue ligne par ligne ni une validation d'exécution de chacun des 60 documents. Les déplacements, fusions et suppressions sont donc des décisions proposées, pas des opérations déjà réalisées. Avant de supprimer une page ou de fusionner un contenu, comparer son texte intégral, ses liens entrants et les références de code/CI qui la consomment.

## Ordre de traitement

1. Finaliser la revue de fond des contenus et de leurs dépendances.
2. Stabiliser les pages communes : configuration, base/migrations, stockage, sauvegardes et vérification.
3. Établir les parcours VPS, Render et Vercel avec les niveaux de preuve clairement indiqués.
4. Migrer les pages, conserver des pointeurs temporaires et mettre à jour tous les liens entrants.
5. Adapter `check-ops-docs.ts` à l'architecture retenue sans imposer de liens artificiels.
6. Exécuter les contrôles documentaires et les tests pertinents ; consigner ce qui n'a pas pu être vérifié sur un hébergeur réel.
