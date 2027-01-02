# Audit de l'inventaire documentaire

- Date de l'inventaire : 29 décembre 2026.
- Référence Git inspectée : `main`, commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`.
- Périmètre : les 60 fichiers Markdown sous `docs/`.
- Méthode : inventaire Git récursif de l'état de référence, puis lectures ciblées du code et des fichiers de configuration associés aux guides (Dockerfile, Compose, Astro, scripts de migration, déploiement et seed). Les huit notes de recherche ont été relues intégralement et leur registre précise les dates de vérification, les sources, les conclusions et les limites. Les revalidations externes du 1er janvier 2027 sont ciblées : elles ne valent pas certification de tous les plans, interfaces ou environnements hébergés.
- État du périmètre : 60 fichiers Markdown dans `docs/` sur le commit de référence ; 144 fichiers Markdown présents dans `docs/` sur la branche après ajout des index de sous-dossiers Research. Le comptage courant inclut aussi les pages de compatibilité ; il ne modifie pas le périmètre historique initial de 60 fichiers. Le comptage décrit l'état actuel de la branche et ne modifie pas le périmètre historique initial de 60 fichiers.
- Statut : inventaire historique et matrice de migration conservés ; la réorganisation documentaire est mise en place sur la branche. Les contrôles de liens/fences et les tests automatisés sont consignés séparément. Ce n'est pas une certification technique ni une preuve de déploiement hébergé.

## Synthèse

| Zone | Fichiers | Décision |
|---|---:|---|
| `docs/adr/` | 10 | Conserver les décisions à leur emplacement. Vérifier les liens et leur statut, sans réécrire l'historique. |
| `docs/agents/` | 3 | Conserver séparé de la documentation utilisateur. |
| `docs/architecture/` | 1 | Conserver ; actualiser la structure cible après comparaison avec l'arborescence réelle. |
| `docs/deployment/` | 6 | Garder comme espace canonique de déploiement ; remplacer l'entrée Render-centrée et séparer installation, mise à jour et reconstruction destructive. |
| `docs/onrender/` | 5 | Dossier présent dans l'instantané initial ; ses quatre fiches et son index ont été migrés vers `docs/deployment/render/reference/`, puis le dossier a été supprimé sur la branche. |
| `docs/operations/` | 27 | Recentrer sur l'exploitation après installation ; trier les guides, références de variables et commandes. |
| `docs/research/` | 8 | Conserver comme dossier de preuves/recherche, daté et sourcé ; ne pas en faire des procédures utilisateur. |
| **Total** | **60** | Aucun document ne doit être supprimé avant migration des informations et vérification des liens. |

## État courant de l'arborescence sur la branche de travail

Le comptage Git récursif effectué sur la tête courante de la branche donne **144 fichiers Markdown sous `docs/`**, dont `docs/README.md`. Il ne s'agit pas de 144 nouveaux documents de contenu : les chiffres incluent les archives, les index et les anciens chemins conservés comme alias.

| Dossier | Markdown sur la branche | Rôle courant |
|---|---:|---|
| `adr/` | 11 | Dix ADR préservées et leur index. |
| `agents/` | 4 | Trois pages d'agents et leur index. |
| `architecture/` | 2 | Arborescence cible préservée et index d'architecture. |
| `archive/` | 8 | Sept instantanés historiques et leur index. |
| `audits/` | 5 | Inventaire, matrice de migration, audit pré-production archivé et index. |
| `deployment/` | 40 | Parcours VPS, Render, Vercel, Quick Starts et références plateforme. |
| `getting-started/` | 2 | Démarrage local et guide de développement. |
| `onrender/` | 0 | Dossier supprimé ; les références canoniques et les recherches ont des propriétaires distincts. |
| `operations/` | 44 | Concepts, base, fournisseurs, incidents, sauvegarde/restauration, contenu, maintenance et alias historiques. |
| `research/` | 24 | Huit recherches regroupées, huit anciens chemins alias, README et index de sous-dossiers. |
| `reference/` | 3 | Index, variables runtime/build et commandes du dépôt. |
| Racine de `docs/` | 1 | Carte documentaire générale. |

Le comptage a été vérifié sur l'arbre Git après la réorganisation et doit être recalculé après tout déplacement ou suppression.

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
| `architecture/target-structure.md` | **Fait sur la branche** : document conservé et indexé ; l'instantané distingue structure cible, structure du commit audité et écarts. |

### Déploiement — 6 fichiers

| Fichier | Devenir proposé |
|---|---|
| `deployment/README.md` | **Fait sur la branche** : index neutre des trois plateformes, règles communes, vérification et limites. |
| `deployment/RENDER-DE-A-Z.md` | **Fait sur la branche** : remplacé par un document historique averti qui renvoie vers installation, mise à jour et reconstruction séparées ; le détail opératoire canonique est dans `deployment/render/`. |
| `deployment/from-zero.md` | **Fait sur la branche** : page historique conservant les anciennes ancres et renvoyant aux runbooks Render canoniques. |
| `deployment/known-limits.md` | **Fait sur la branche** : limites classées par hébergement, base/migrations, stockage, facturation et exploitation. |
| `deployment/pre-prod-audit.md` | **Fait sur la branche** : rapport archivé sous `audits/2026-12-pre-production.md` ; l'ancien chemin reste une page de compatibilité qui conserve ses ancres. |
| `deployment/verification.md` | **Fait sur la branche** : séparation entre preuve CI, validation hébergée et tests manuels à faire. |

### Références Render — 5 fichiers

| Fichier | Devenir proposé |
|---|---|
| `onrender/README.md` | **Supprimé** après migration vers `deployment/render/reference/README.md` et `research/README.md`. |
| `onrender/domains.md` | **Supprimé** ; fiche canonique sous `deployment/render/reference/domains.md`. |
| `onrender/health-checks.md` | **Supprimé** ; fiche canonique sous `deployment/render/reference/health-checks.md`. |
| `onrender/postgres.md` | **Supprimé** ; fiche canonique sous `deployment/render/reference/postgres.md`. |
| `onrender/web-service.md` | **Supprimé** ; fiche canonique sous `deployment/render/reference/web-service.md`. |

### Exploitation et maintenance — 27 fichiers

| Fichier | Devenir proposé |
|---|---|
| `operations/index.md` | **Fait sur la branche** : index centré sur maintenance et incidents ; les déploiements pointent vers `deployment/`. |
| `operations/learn.md` | **Fait sur la branche** : page de compatibilité vers les concepts d'exploitation canoniques ; anciennes ancres conservées comme renvois, sans parcours concurrent. |
| `operations/redirects.txt` | Retiré : aucun mécanisme de redirection HTTP ne consommait ce manifeste ; les anciennes pages utiles restent des stubs Markdown. |
| `operations/urls.txt` | Retiré avec l'ancien vérificateur ; le nouveau contrôle résout directement les chemins et ancres des fichiers présents. |
| `operations/guides/appliquer-une-migration.md` | **Réécrit sur la branche** : sauvegarde, distinction base neuve/historique, migrations, variables d'environnement et risques de rollback ; les commandes tiennent compte des options `--env-file`. |
| `operations/guides/corriger-en-production.md` | **Réécrit sur la branche** : diagnostic non destructif, séparation contenu/code/schéma et limites du rollback. |
| `operations/guides/deployer-sur-render.md` | **Fait sur la branche** : page de compatibilité, renvoie aux runbooks Render. |
| `operations/guides/deployer-sur-vercel.md` | **Fait sur la branche** : page de compatibilité vers le guide Vercel canonique, sans procédure concurrente. |
| `operations/guides/deployer-sur-vps-ionos.md` | **Fait sur la branche** : page de compatibilité vers les guides Node/systemd et Compose ; périmètre IONOS expliqué séparément. |
| `operations/guides/renseigner-les-mentions-legales.md` | **Réécrit sur la branche** : édition CMS séparée de la validation juridique/fiscale. |
| `operations/guides/sauvegarder-et-restaurer.md` | **Réécrit sur la branche** : la sauvegarde Compose ne couvre que PostgreSQL ; uploads et factures doivent avoir un plan séparé ; restauration explicitement à tester. |
| `operations/guides/verifier-la-base-render.md` | **Réécrit sur la branche** : `SITE_URL` est canonique, `BETTER_AUTH_URL` seulement un alias ; distinction entre body de health check et en-têtes HTTP. |
| `operations/reference/ASTRO_ADAPTER.md` | Ancien chemin conservé comme renvoi vers `docs/reference/runtime-configuration.md#astro-adapter`. |
| `operations/reference/BETTER_AUTH_SECRET.md` | Ancien chemin conservé comme renvoi vers la section `BETTER_AUTH_SECRET` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/DATABASE_URL.md` | Ancien chemin conservé comme renvoi vers la section `DATABASE_URL` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/DB_WAIT_DELAY_MS.md` | Ancien chemin conservé comme renvoi vers la section `DB_WAIT_DELAY_MS` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/DB_WAIT_MAX_ATTEMPTS.md` | Ancien chemin conservé comme renvoi vers la section `DB_WAIT_MAX_ATTEMPTS` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/HOST.md` | Ancien chemin conservé comme renvoi vers la section `HOST` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/PGSSLMODE.md` | Ancien chemin conservé comme renvoi vers la section `PGSSLMODE` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/PORT.md` | Ancien chemin conservé comme renvoi vers la section `PORT` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/SITE_URL.md` | Ancien chemin conservé comme renvoi vers la section `SITE_URL` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/UPLOADS_DIR.md` | Ancien chemin conservé comme renvoi vers la section `UPLOADS_DIR` de `docs/reference/runtime-configuration.md`. |
| `operations/reference/pnpm-check-migrations.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |
| `operations/reference/pnpm-db-baseline.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |
| `operations/reference/pnpm-db-check.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |
| `operations/reference/pnpm-db-migrate.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |
| `operations/reference/pnpm-db-seed.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |
| `operations/reference/pnpm-db-wait.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |
| `operations/reference/pnpm-seed-admin.md` | Ancien chemin conservé comme renvoi vers la section dédiée de `docs/reference/commands.md`. |

### Recherche et sources — 8 fichiers

| Fichier | Devenir proposé |
|---|---|
| `research/french-invoicing-compliance.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/compliance/french-invoicing.md`. Note relue intégralement ; revalidation réglementaire à refaire avant décision légale. |
| `research/legal-identity-sources.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/legal/identity-sources.md`. Note relue intégralement ; les informations privées/site web sont signalées comme restant à confirmer par le propriétaire. |
| `research/reference-repos-astro.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/architecture/astro-reference-repositories.md`. Note relue intégralement ; les instantanés sont identifiés comme historiques, pas comme garantie de compatibilité actuelle. |
| `research/render-health-primary.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/platforms/render/health-checks.md`. Note relue intégralement ; contrôles externes ciblés consignés dans le registre Research. |
| `research/render-postgres-primary.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/platforms/render/postgres.md`. Note relue intégralement ; contrôles externes ciblés consignés dans le registre Research. |
| `research/render-web-service-primary.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/platforms/render/web-service.md`. Note relue intégralement ; contrôles externes ciblés consignés dans le registre Research. |
| `research/vercel-primary.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/platforms/vercel/primary-sources.md`. Note relue intégralement ; contrôles externes ciblés consignés dans le registre Research. |
| `research/vps-ionos-primary.md` | Ancien chemin conservé comme renvoi ; contenu canonique regroupé sous `research/platforms/vps/ionos.md`. Note relue intégralement ; contrôles externes ciblés consignés dans le registre Research. |

## Constats transverses initiaux et traitement

1. **Entrées Render concurrentes — traité :** les anciennes pages `RENDER-DE-A-Z.md`, `from-zero.md` et le guide Render sous `operations/guides/` sont maintenant des pages historiques/de compatibilité. Les runbooks canoniques sont sous `deployment/render/`.
2. **Index de déploiement asymétrique — traité :** `deployment/README.md` est devenu un point d'entrée neutre pour VPS, Render et Vercel.
3. **Mélange déploiement/maintenance — traité :** `operations/index.md` pointe vers le déploiement et se concentre sur les opérations post-installation.
4. **Reconstruction destructive — traité :** installation initiale, mise à jour et reconstruction Render ont des procédures séparées ; la procédure destructive est signalée.
5. **Guides VPS/Vercel mal rangés — traité :** les pages sous `operations/guides/` sont des pointeurs de compatibilité vers `deployment/vps/` et `deployment/vercel/`.
6. **Références Render parallèles — traité :** les fiches canoniques sont sous `deployment/render/reference/`; les quatre fichiers et l'index de l'ancien dossier `onrender/` ont été supprimés. Les recherches sont sous `research/platforms/render/`.
7. **README racine concurrent — traité :** le README racine renvoie vers l'index documentaire et garde les informations de développement local.
8. **Contrôle documentaire général — mis en place et exécuté :** `scripts/check-docs.ts` parcourt `docs/` et les documents racine retenus ; il vérifie les liens Markdown locaux, les ancres de titres et les fences équilibrées. `pnpm check:docs` a réussi dans le workflow GitHub Actions [#532311](https://github.com/Ishaq74/les-rochers-blancs/actions/runs/53231115448) sur le commit `19130d5ccfe8b9dd892c314806e1cd91517f0e09` le 2 janvier 2027 ; 148 fichiers Markdown ont été contrôlés (144 dans `docs/` et quatre à la racine). Le contrôle ne valide pas les liens externes, l'exactitude technique ni les déploiements réels.
9. **Anciens manifestes d'URL — retirés :** `urls.txt` et `redirects.txt` n'étaient consommés par aucun mécanisme de redirection réel ; ils ont été supprimés avec l'ancien vérificateur.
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

Le nouveau contrôle `scripts/check-docs.ts` remplace progressivement le périmètre étroit de l'ancien script :
- parcours récursif des Markdown sous `docs/`, plus README racine, AGENTS, standards et glossaire ;
- liens locaux relatifs et root-relative `/docs/`, ancres de titres et dossiers indexés ;
- fences équilibrées sans liste fermée de langages ;
- commande `pnpm check:docs`, appelée individuellement dans le workflow avant `pnpm audit` et à la fin de `pnpm check`.

Limites restantes : le nouveau script ne valide pas le contenu technique des procédures, les liens externes, la vérité des ancres dans les systèmes de publication tiers ni le comportement des déploiements. Le contrôle a passé dans le workflow [#532311](https://github.com/Ishaq74/les-rochers-blancs/actions/runs/53231115448) sur le SHA `19130d5ccfe8b9dd892c314806e1cd91517f0e09` (148 fichiers Markdown) ; l'ancien `check-ops-docs.ts` et ses manifestes sans consommateur ont été retirés.

## État de réalisation au moment de cette révision

- Carte globale, Getting Started, index Architecture/ADR/Agents/Audits/Research, et index Deployment : mis en place.
- Références variables et commandes regroupées sous `docs/reference/` ; les anciens chemins sont des stubs vers les ancres centrales.
- Operations réparti par concepts, base, incidents, sauvegarde/restauration et contenu ; anciens chemins `guides/` conservés comme renvois.
- Huit recherches déplacées sous `research/platforms/`, `compliance/`, `legal/` et `architecture/`; leurs dates, sources, statuts et documents opérationnels soutenus sont recensés dans `docs/research/README.md`. Les anciens chemins restent des renvois. Le texte source a été préservé lors du déplacement.
- `docs/onrender/` est supprimé après migration des références et vérification des liens ; `deployment/render/reference/` est l'unique propriétaire technique des références Render.
- Le nouveau `pnpm check:docs` est câblé en CI avant l'audit des dépendances et a réussi sur le commit `47802b8d48f3745fc4e60a9697521958ede2097e` (workflow #53231115448, 148 Markdown contrôlés). `pnpm audit --audit-level moderate` échoue ensuite avec 13 vulnérabilités (2 high, 9 moderate, 2 low) dans l'arbre de dépendances non modifié par ce chantier. L'audit n'a pas été contourné, son seuil n'a pas été abaissé et aucune dépendance n'a été volontairement montée de version.
- La revue intégrale des huit notes de recherche est terminée et consignée dans `docs/research/README.md`. La référence runtime a été recoupée avec les 42 clés de `.env.example` et les lectures du code ; les aliases, phases et limites sont signalés.
- Docker Compose complet, bootstrap admin, restauration de volumes réels et qualification VPS/Render/Vercel restent non testés ; les guides les affichent comme validations à effectuer, et non comme acquis.

Cet audit reste un document vivant. Il ne faut pas afficher un taux de complétion de 99 % tant que les éléments ci-dessus ne sont pas clos ou explicitement acceptés comme limites.

## Limites de cet audit

L'inventaire historique de 60/60 fichiers sous `docs/` se rapporte au commit de référence audité, pas à l'état courant de la branche. Sur la branche de travail, le dépôt contient maintenant 144 pages Markdown sous `docs/`, y compris les destinations canoniques et les stubs de compatibilité. Les huit notes de recherche ont été relues intégralement ; les guides de parcours, runbooks, références centrales et index structurants ont été relus à leur destination. Les archives et stubs sont explicitement historiques/de compatibilité et ne sont pas présentés comme des sources canoniques. Cette revue documentaire ne remplace ni une relecture d'usage indépendante par un nouvel arrivant ni une validation sur hébergement réel.

## Validation finale et limites explicitement ouvertes

- **Documentation** : la carte globale, les parcours Getting Started / Deployment / Operations, les références centrales, la recherche classée, les alias historiques et le contrôle documentaire sont en place. Les huit notes de recherche ont été relues intégralement ; la référence runtime couvre les 42 clés de `.env.example`.
- **Dernière preuve CI disponible au moment de cette révision** : [workflow #532311](https://github.com/Ishaq74/les-rochers-blancs/actions/runs/53231115448), commit `19130d5ccfe8b9dd892c314806e1cd91517f0e09`. Le contrôle `pnpm check:docs` a validé 148 fichiers Markdown ; `pnpm check:migrations`, `pnpm check` (135 fichiers de tests, 675 tests), les builds Node/Vercel, les smoke tests et l'exercice CI de restauration PostgreSQL + archives synthétiques ont réussi. L'étape finale `pnpm audit --audit-level moderate` a échoué avec 13 vulnérabilités (2 high, 9 moderate, 2 low). Aucune dépendance ni lockfile n'a été modifié dans ce chantier et l'audit n'a pas été affaibli.
- **Phase 8 — relecture d'usage indépendante** : non attestée. Le PDF demande une personne qui ne connaît pas la structure du dépôt ; une relecture par l'auteur de la migration ou par l'assistant ne doit pas être présentée comme indépendante. Cette validation doit être consignée par une personne externe au chantier.
- **Validations d'hébergement** : Docker Compose sur hôte jetable, VPS/Render/Vercel réels et restauration sur des données/volumes d'hébergement ne sont pas exécutés ici. Les guides affichent donc ces cibles comme non testées ou à qualifier ; aucun statut production-ready n'est revendiqué.
- **Données juridiques/éditoriales** : les informations non établies par source publique restent à confirmer par le propriétaire ; la documentation le signale.

Les éléments ci-dessus distinguent les livrables documentaires achevés des vérifications qui exigent un lecteur humain indépendant, un propriétaire métier ou un environnement hébergé. Ils ne justifient aucune modification du code applicatif, des dépendances ou de la production dans le cadre de ce chantier documentaire.
