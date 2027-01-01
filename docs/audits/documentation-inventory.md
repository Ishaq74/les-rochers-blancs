# Audit de l'inventaire documentaire

- Date de l'inventaire : 29 décembre 2026.
- Référence Git inspectée : `main`, commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`.
- Périmètre : les 60 fichiers Markdown sous `docs/`.
- Méthode : inventaire Git récursif de l'état de référence, puis lectures ciblées du code et des fichiers de configuration associés aux guides (Dockerfile, Compose, Astro, scripts de migration, déploiement et seed). Les documents de recherche volumineux et plusieurs notes spécialisées n'ont pas encore fait l'objet d'une relecture critique intégrale.
- État du périmètre : 60 fichiers Markdown dans `docs/` sur le commit de référence ; 107 fichiers Markdown présents dans `docs/` sur la branche de travail après ajout des index, runbooks, références Render regroupées, références de configuration canoniques et archives. Les 47 ajouts ne doivent pas être confondus avec l'inventaire historique.
- Statut : audit de structure et de cohérence ciblé, accompagné d'une refonte en cours. Ce n'est pas une certification technique ni une preuve de déploiement.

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
| `adr/0002-review-account-comment-guest.md` | **Fait sur la branche** : statut « remplacée » ajouté ; l'ADR 0009 et le code du module blog confirment que Comment et Review appartiennent à un Account. Historique préservé. |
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
| `deployment/README.md` | **Fait sur la branche** : index neutre des trois plateformes, règles communes, vérification et limites. |
| `deployment/RENDER-DE-A-Z.md` | **Fait sur la branche** : remplacé par un document historique averti qui renvoie vers installation, mise à jour et reconstruction séparées ; le détail opératoire canonique est dans `deployment/render/`. |
| `deployment/from-zero.md` | **Fait sur la branche** : page historique conservant les anciennes ancres et renvoyant aux runbooks Render canoniques. |
| `deployment/known-limits.md` | **Fait sur la branche** : limites classées par hébergement, base/migrations, stockage, facturation et exploitation. |
| `deployment/pre-prod-audit.md` | **Fait sur la branche** : rapport archivé sous `audits/pre-prod-audit-2026-12-18.md` ; l'ancien chemin reste une page de compatibilité qui conserve ses ancres. |
| `deployment/verification.md` | **Fait sur la branche** : séparation entre preuve CI, validation hébergée et tests manuels à faire. |

### Références Render — 5 fichiers

| Fichier | Devenir proposé |
|---|---|
| `onrender/README.md` | **Fait sur la branche** : index de références de plateforme ; les runbooks sont sous `deployment/render/`. |
| `onrender/domains.md` | **Fait sur la branche** : page de compatibilité conservant les anciennes ancres ; fiche canonique déplacée sous `deployment/render/reference/domains.md`. |
| `onrender/health-checks.md` | **Fait sur la branche** : page de compatibilité conservant les anciennes ancres ; fiche canonique déplacée sous `deployment/render/reference/health-checks.md`. |
| `onrender/postgres.md` | **Fait sur la branche** : page de compatibilité conservant les anciennes ancres ; fiche canonique déplacée sous `deployment/render/reference/postgres.md`. |
| `onrender/web-service.md` | **Fait sur la branche** : page de compatibilité conservant les anciennes ancres ; fiche canonique déplacée sous `deployment/render/reference/web-service.md`. |

### Exploitation et maintenance — 27 fichiers

| Fichier | Devenir proposé |
|---|---|
| `operations/index.md` | **Fait sur la branche** : index centré sur maintenance et incidents ; les déploiements pointent vers `deployment/`. |
| `operations/learn.md` | **Partiellement fait** : recentré sur l'exploitation post-déploiement ; anciennes ancres Learn maintenues comme liens de compatibilité. Concepts déplacés vers `deployment/shared/` et runbooks plateforme. |
| `operations/redirects.txt` | Conserver temporairement comme inventaire de compatibilité ; vérifier qu'un mécanisme de redirection réel le consomme avant de lui attribuer cet effet. |
| `operations/urls.txt` | Conserver comme registre de liens si le script en dépend ; documenter son format et éviter qu'il devienne une seconde source éditoriale. |
| `operations/guides/appliquer-une-migration.md` | **Réécrit sur la branche** : sauvegarde, distinction base neuve/historique, migrations, variables d'environnement et risques de rollback ; les commandes tiennent compte des options `--env-file`. |
| `operations/guides/corriger-en-production.md` | **Réécrit sur la branche** : diagnostic non destructif, séparation contenu/code/schéma et limites du rollback. |
| `operations/guides/deployer-sur-render.md` | **Fait sur la branche** : page de compatibilité, renvoie aux runbooks Render. |
| `operations/guides/deployer-sur-vercel.md` | **Fait sur la branche** : page de compatibilité vers le guide Vercel canonique, sans procédure concurrente. |
| `operations/guides/deployer-sur-vps-ionos.md` | **Fait sur la branche** : page de compatibilité vers les guides Node/systemd et Compose ; périmètre IONOS expliqué séparément. |
| `operations/guides/renseigner-les-mentions-legales.md` | **Réécrit sur la branche** : édition CMS séparée de la validation juridique/fiscale. |
| `operations/guides/sauvegarder-et-restaurer.md` | **Réécrit sur la branche** : la sauvegarde Compose ne couvre que PostgreSQL ; uploads et factures doivent avoir un plan séparé ; restauration explicitement à tester. |
| `operations/guides/verifier-la-base-render.md` | **Réécrit sur la branche** : `SITE_URL` est canonique, `BETTER_AUTH_URL` seulement un alias ; distinction entre body de health check et en-têtes HTTP. |
| `operations/reference/ASTRO_ADAPTER.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/ASTRO_ADAPTER.md`, désormais canonique. |
| `operations/reference/BETTER_AUTH_SECRET.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/BETTER_AUTH_SECRET.md`, désormais canonique. |
| `operations/reference/DATABASE_URL.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/DATABASE_URL.md`, désormais canonique. |
| `operations/reference/DB_WAIT_DELAY_MS.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/DB_WAIT_DELAY_MS.md`, désormais canonique. |
| `operations/reference/DB_WAIT_MAX_ATTEMPTS.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/DB_WAIT_MAX_ATTEMPTS.md`, désormais canonique. |
| `operations/reference/HOST.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/HOST.md`, désormais canonique. |
| `operations/reference/PGSSLMODE.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/PGSSLMODE.md`, désormais canonique. |
| `operations/reference/PORT.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/PORT.md`, désormais canonique. |
| `operations/reference/SITE_URL.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/SITE_URL.md`, désormais canonique. |
| `operations/reference/UPLOADS_DIR.md` | Ancien chemin conservé comme renvoi vers `deployment/shared/reference/UPLOADS_DIR.md`, désormais canonique. |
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

## Constats transverses initiaux et traitement

1. **Entrées Render concurrentes — traité :** les anciennes pages `RENDER-DE-A-Z.md`, `from-zero.md` et le guide Render sous `operations/guides/` sont maintenant des pages historiques/de compatibilité. Les runbooks canoniques sont sous `deployment/render/`.
2. **Index de déploiement asymétrique — traité :** `deployment/README.md` est devenu un point d'entrée neutre pour VPS, Render et Vercel.
3. **Mélange déploiement/maintenance — traité :** `operations/index.md` pointe vers le déploiement et se concentre sur les opérations post-installation.
4. **Reconstruction destructive — traité :** installation initiale, mise à jour et reconstruction Render ont des procédures séparées ; la procédure destructive est signalée.
5. **Guides VPS/Vercel mal rangés — traité :** les pages sous `operations/guides/` sont des pointeurs de compatibilité vers `deployment/vps/` et `deployment/vercel/`.
6. **Références Render parallèles — traité :** les fiches canoniques sont sous `deployment/render/reference/`; les anciens chemins `onrender/` restent des pointeurs.
7. **README racine concurrent — traité :** le README racine renvoie vers l'index documentaire et garde les informations de développement local.
8. **Contrôle documentaire trop restreint — script réécrit, exécution CI non confirmée :** le nouveau script parcourt récursivement `docs/` et prend en compte le README racine. Il contrôle les liens locaux, les ancres, les blocs de code, les références de commandes/variables, le manifeste d'alias et le registre d'URL. Il ne valide toujours pas l'exactitude technique des procédures, les liens externes ni les déploiements réels.
9. **Manifestes d'URL — limite toujours présente :** `redirects.txt` et `urls.txt` sont des registres documentaires ; ils ne configurent aucune redirection HTTP.
10. **Périmètre IONOS — traité dans la documentation :** le guide distingue IONOS Cloud/DCD des offres VPS grand public et sépare ces détails du parcours générique Linux.



## Constats de fond vérifiés pendant la refonte

### Contradictions ou risques corrigés dans la documentation de la branche

1. **Auteurs de commentaires :** ADR 0002 décrivait encore un commentaire Guest, alors qu'ADR 0009, le module blog et le schéma associent le commentaire à un compte authentifié. ADR 0002 est maintenant explicitement marquée comme remplacée ; son texte historique est conservé.
2. **Origine publique Render :** une ancienne procédure disait de prendre `BETTER_AUTH_URL` comme origine principale. Le code donne la priorité à `SITE_URL`; `BETTER_AUTH_URL` n'est qu'un alias de compatibilité. La procédure a été corrigée.
3. **Vérification HTTP :** une ancienne étape utilisait `curl -I` puis affirmait vérifier le corps JSON. Une requête HEAD ne lit pas le corps ; la documentation sépare désormais `curl -fsS` (corps) et `curl -sSI` (en-têtes).
4. **Sauvegardes Compose :** le service `backup` lance `pg_dump` et garde 30 jours d'archives SQL ; il ne sauvegarde pas les volumes `uploads_data` et `invoices_data`. Le guide de restauration l'explicite.
5. **Bootstrap admin Compose :** le service `seed-admin` reçoit des variables via `env_file: .env`, mais ne monte pas `.env` comme fichier. Le script package `seed:admin` utilise `tsx --env-file=.env`. Le service de migration, lui, monte le fichier. Le bootstrap admin Compose est donc un **risque de configuration non validé**, pas un parcours réputé testé. La branche décrit un contournement manuel prudent et demande un test Compose réel avant d'affirmer que le bootstrap automatique fonctionne.
6. **Chargement des variables :** `db:wait` et `db:migrate` lisent l'environnement du processus ; les alias `db:baseline`, `db:check`, `db:seed`, `seed:admin` et `check:migrations` utilisent `tsx --env-file=.env`. Un `EnvironmentFile=` systemd ou un `env_file:` Compose injecte des variables, mais ne crée pas un fichier `.env`. Les runbooks Render/VPS et les fiches de commande précisent désormais cette distinction.
7. **Migration Render :** le Dockerfile définit une cible `migrate`, mais la cible par défaut `runtime` ne contient ni `drizzle/`, ni `drizzle.config.ts`, ni `drizzle-kit`. Le simple fait que Render propose *Pre-Deploy* ne prouve pas qu'il puisse exécuter les migrations dans l'image runtime. Le runbook choisit l'exécution depuis une machine d'administration.
8. **IONOS :** les notes de recherche officielles citées concernent IONOS Cloud / DCD / Compute Engine. Elles ne démontrent pas les mêmes écrans pour toutes les offres VPS IONOS grand public ; le guide sépare donc la procédure Linux générique du périmètre Cloud.
9. **Vercel :** le build Vercel est vérifié en CI, mais pas le runtime hébergé. Les chemins locaux d'uploads et factures ne sont pas un stockage durable pour des fonctions serverless ; un stockage objet intégré au code et des tests réels restent nécessaires.


10. **Snapshots disque Render :** en plus des backups Postgres, Render documente des snapshots automatiques du disque persistant toutes les 24 heures, conservés sept jours dans la même région. Une restauration remplace tout le disque et perd les changements postérieurs. Les runbooks précisent désormais que ce mécanisme ne remplace pas une copie indépendante à long terme.
11. **Référence PgBouncer :** l'ancienne fiche Postgres pointait vers un ancien slug de documentation Render `connection-pooling`. L'URL actuelle est `postgresql-connection-pooling` ; le lien a été corrigé et la source revérifiée.
12. **Caddy sur VPS :** le `Caddyfile` consomme `SITE_URL` et `APP_UPSTREAM`, alors que seul `SITE_URL` figure dans `.env.example`. Le guide Node/systemd explique maintenant que ces valeurs doivent aussi être disponibles dans l'environnement du service Caddy, et montre la validation avec les variables explicites.
13. **Comptage de l'architecture :** le relevé des blobs Git sur le commit audité confirme 14 modules et 223 fichiers sous `src/modules/`, ainsi que 34 fichiers `src/core/`, 263 `src/components/`, 41 `src/pages/` et 32 fichiers de données sous `src/database/data/`. L'instantané dans `architecture/target-structure.md` a été corrigé et lié au SHA de référence.

### Constats supplémentaires vérifiés

14. **Port Render par défaut :** Render attend par défaut le port `10000`, tandis que le Dockerfile de ce dépôt définit `HOST=0.0.0.0`, `PORT=4321`, expose `4321` et exécute son `HEALTHCHECK` sur `localhost:4321`. Le guide Render demande maintenant de définir explicitement `PORT=4321` dans le service pour aligner le routage et l'image. Le fait plateforme est sourcé dans [Render Web Services](https://render.com/docs/web-services), vérifié le 29 décembre 2026.
15. **PostgreSQL Render :** la documentation officielle consultée le 29 décembre 2026 indique que la version PostgreSQL proposée par défaut est 18 et que les connexions internes exigent le même compte Render et la même région. Le projet est actuellement aligné sur PostgreSQL 17 ; le runbook demande donc une sélection explicite de cette version.
16. **Email sur Render Free :** Render bloque le port TCP sortant 25 sur tous les services et les ports SMTP 465/587 sur les Web Services Free. Les runbooks précisent qu'un provider API (RESEND/BREVO) passe par HTTPS, alors que NODEMAILER SMTP sur 465/587 nécessite une instance payante. Le disque persistant requis pour les uploads et factures nécessite lui aussi un service payant. Source : [Render Outbound Connection Limits](https://render.com/docs/outbound-connections), vérifié le 29 décembre 2026.

## Contrôle documentaire

Le script `scripts/check-ops-docs.ts` a été réaligné sur les règles actuelles :
- parcours récursif de Markdown dans `docs/` et prise en compte du README racine pour les liens ;
- liens relatifs, ancres, dossiers indexés et blocs de code non fermés ;
- couverture d'un ensemble explicite de commandes et variables de référence ;
- validation des destinations du manifeste `redirects.txt` ;
- comparaison du registre `urls.txt` avec les pages et ancres existantes.

Limites restantes du script : il ne valide pas le contenu technique des commandes, les liens externes, les syntaxes de liens Markdown de référence, ni le comportement des déploiements. Son exécution en CI sur cette branche n'est pas encore confirmée.

## État de réalisation au moment de cette révision

- Architecture et index de navigation : implémentés sur la branche.
- Runbooks distincts VPS, Render et Vercel : rédigés sur la branche.
- Anciennes entrées de déploiement : converties en pages de compatibilité ou historiques ; aucune information applicative n'est supprimée de `main`.
- Matrice de devenir des 60 fichiers initiaux : renseignée.
- Relecture intégrale des huit dossiers de recherche et de toutes les références métier : encore incomplète.
- Contrôle automatisé : le script a été réécrit, mais n'a pas encore été exécuté par `pnpm check:ops-docs` sur la tête courante. Le run GitHub Actions du 1er janvier 2027 s'est arrêté à `pnpm audit` avec 13 vulnérabilités signalées (2 high, 9 moderate, 2 low), avant `pnpm check`. Le PR ne modifie ni `package.json`, ni `pnpm-lock.yaml`, ni le workflow ; ces alertes proviennent donc de l'arbre de dépendances déjà présent sur `main`. Ne pas déclarer la CI verte.
- Vérification réelle : Docker/Compose complet, Render, Vercel runtime, VPS réel, restauration base + fichiers et bootstrap admin Compose restent à exécuter.

Cet audit reste un document vivant. Il ne faut pas afficher un taux de complétion de 99 % tant que les éléments ci-dessus ne sont pas clos ou explicitement acceptés comme limites.

## Limites de cet audit

Cet inventaire est complet sur le plan des chemins (60/60 fichiers Markdown sous `docs/`). Il ne constitue pas encore une revue ligne par ligne ni une validation d'exécution de chacun des 60 documents. Les déplacements, fusions et suppressions sont donc des décisions proposées, pas des opérations déjà réalisées. Avant de supprimer une page ou de fusionner un contenu, comparer son texte intégral, ses liens entrants et les références de code/CI qui la consomment.

## Travaux restants avant une fusion sereine

1. Terminer la relecture critique intégrale des huit dossiers de recherche et des références métier/réglementaires, en vérifiant les dates, les autorités des sources et les conclusions reprises dans les runbooks.
2. Faire exécuter `pnpm check:ops-docs` et `pnpm check` sur la tête courante. Le run actuel s'arrête avant ces étapes à cause de `pnpm audit` ; résoudre ou accepter explicitement les vulnérabilités préexistantes sans les masquer.
3. Construire et démarrer la stack Docker Compose sur un environnement jetable ; vérifier `migrate`, le bootstrap admin, les volumes, Caddy et la restauration PostgreSQL + fichiers.
4. Qualifier les procédures sur de vrais environnements VPS, Render et Vercel si ces cibles doivent être annoncées comme production-ready. Le statut actuel reste celui d'une documentation de déploiement avec limites de validation explicites.
5. Une fois les contrôles passés, relire le diff final et fusionner en squash ; supprimer la branche de travail si l'outil d'administration du dépôt permet cette action.
