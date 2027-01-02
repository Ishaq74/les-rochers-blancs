# Commandes et scripts du dépôt

Cette page regroupe les commandes opérationnelles et de validation qui possédaient auparavant une fiche minuscule chacune. Elle décrit leurs effets et leurs précautions ; les runbooks indiquent leur ordre d'exécution dans un scénario précis.

## Règles de lecture

- Exécuter les commandes depuis la racine du dépôt, sauf indication contraire.
- Les alias pnpm ne chargent pas tous `.env`. Les scripts indiqués avec `tsx --env-file=.env` exigent un vrai fichier à la racine ; `env_file:` Compose et `EnvironmentFile=` systemd injectent des variables au processus mais ne créent pas ce fichier.
- En production, utiliser uniquement l'environnement et la base explicitement vérifiés. Ne jamais lancer une commande de seed, baseline ou migration par automatisme.
- Pour toute commande qui touche à la base, sauvegarder la base et les fichiers persistants concernés lorsque le scénario le nécessite.

## Index rapide

| Commande | Effet | Précondition / risque |
|---|---|---|
| [`pnpm check:migrations`](#pnpm-check-migrations) | Applique les migrations sur une base jetable. | Ne prouve pas la compatibilité des données de production. |
| [`pnpm db:baseline`](#pnpm-db-baseline) | Marque les migrations connues comme appliquées pour un schéma historique complet. | Uniquement schéma complet et journal vide ; refuse un schéma partiel. |
| [`pnpm db:check`](#pnpm-db-check) | Vérifie la connexion et l'état de la base. | Nécessite la bonne `DATABASE_URL`. |
| [`pnpm db:migrate`](#pnpm-db-migrate) | Applique les migrations versionnées manquantes. | Modifie le schéma ; sauvegarde préalable en production. |
| [`pnpm db:reset`](#reinitialisation-et-installation-complete) | Recrée les schémas puis applique les migrations, sans seed. | **Efface toute la base** ; confirmation par saisie du nom de la base. |
| [`pnpm db:reset:seed`](#reinitialisation-et-installation-complete) | Reset complet, migrations et seed. | **Efface toute la base** puis remplace les données par le seed. |
| [`pnpm db:reset:full`](#reinitialisation-et-installation-complete) | Reset complet, migrations, seed et compte admin. | **Efface toute la base** ; exige aussi le secret admin. |
| [`pnpm db:setup`](#reinitialisation-et-installation-complete) | Sans reset : baseline, migrations, seed et compte admin. | Le seed et le mot de passe admin peuvent remplacer des données existantes. |
| [`pnpm db:seed`](#pnpm-db-seed) | Supprime puis recrée les lignes ciblées par le manifeste. | Peut réinitialiser des personnalisations CMS ; sauvegarde et revue du manifeste avant exécution. |
| [`pnpm db:wait`](#pnpm-db-wait) | Attend la disponibilité de PostgreSQL. | Variables déjà injectées au processus ; pas de chargement automatique de `.env`. |
| [`pnpm seed:admin`](#pnpm-seed-admin) | Crée ou met à jour le mot de passe du compte indiqué. | Peut réinitialiser le mot de passe d'un utilisateur existant ; contrôler l'adresse. |

## Séquence de migration

Pour les préconditions, l'ordre complet, les sauvegardes et les procédures de reprise, utiliser [Appliquer une migration](../operations/database/apply-migration.md) et [PostgreSQL et migrations](../deployment/shared/database-and-migrations.md).

## pnpm check migrations

```bash
pnpm check:migrations
```

Exécute `scripts/check-migrations.ts` avec `tsx --env-file=.env`. Le script package exige donc un fichier `.env` à la racine ; pour un environnement qui injecte directement les variables, utiliser `pnpm exec tsx scripts/check-migrations.ts`. Le script crée une base jetable, applique chaque fichier `drizzle/*.sql` en suivant les séparateurs `statement-breakpoint`, puis supprime la base. La CI lance ce contrôle. Il ne valide pas une mise à niveau sur une copie de la base de production.

## pnpm db baseline

```bash
pnpm db:baseline
```

Exécute `scripts/db-baseline.ts` avec `tsx --env-file=.env`. Il exige donc un vrai fichier `.env` à la racine. Si les variables sont fournies par systemd, Render ou un autre environnement sans ce fichier, exécuter directement `pnpm exec tsx scripts/db-baseline.ts` après export de `DATABASE_URL`.

Sur une base vide, le script ne fait rien afin que les migrations créent le schéma. Sur une base déjà remplie avec journal Drizzle vide, il vérifie que toutes les tables attendues par les migrations existent avant de marquer les migrations connues comme appliquées. Il refuse un schéma partiel ou étranger et n'écrit alors rien dans le journal. Ce n'est jamais un contournement d'une migration échouée.

## pnpm db check

```bash
pnpm db:check
```

Exécute `scripts/db-check.ts` avec `tsx --env-file=.env`. Il charge donc un fichier `.env` à la racine. Si les variables sont injectées au processus et qu'aucun fichier n'existe, appeler directement `pnpm exec tsx scripts/db-check.ts`. Le script vérifie la connexion à `DATABASE_URL`, affiche l'hôte, la base et l'utilisateur courants, puis compte les tables du schéma `public`. Une connexion impossible termine avec un code 1.

## pnpm db migrate

```bash
pnpm db:migrate
```

Lance `drizzle-kit migrate`. Le fichier `drizzle.config.ts` lit directement `process.env.DATABASE_URL` ; il faut donc fournir la variable au processus. Le script package ne charge pas `.env` lui-même. La commande applique les fichiers `drizzle/*.sql` absents du journal `drizzle.__drizzle_migrations`. Elle doit être exécutée depuis la racine du dépôt dans un environnement contenant `drizzle/`, `drizzle.config.ts` et les dépendances Drizzle nécessaires.

## Réinitialisation et installation complète

Ces quatre alias orchestrent `scripts/db-reset.ts` avec le même `DATABASE_URL`. Ils affichent l'hôte, le port et le nom de la base, mais jamais ses identifiants. Le runner attend PostgreSQL avec `db:wait`, exécute le reset éventuel, le baseline, les migrations puis les étapes demandées, et termine par `db:check`.

```bash
# Base entièrement recréée, schéma migré, sans aucune donnée de seed.
pnpm db:reset

# Base entièrement recréée, schéma migré, puis seed du manifeste.
pnpm db:reset:seed

# Même chose, puis création/mise à jour du compte admin de l'environnement.
pnpm db:reset:full

# Installation ou mise à jour SANS reset : baseline, migrations, seed et admin.
pnpm db:setup
```

Les trois variantes `db:reset*` suppriment les schémas `public` et `drizzle`, donc **toutes les tables, données et le journal de migrations**, avant de les recréer. Elles exigent la saisie du nom exact de la base dans un terminal interactif. Pour une automatisation explicitement configurée, `pnpm exec tsx scripts/db-reset.ts --seed --admin --yes` supprime l'invite ; ne jamais ajouter `--yes` aux alias du package. Aucune de ces commandes ne sauvegarde la base : vérifier `DATABASE_URL` et faire une sauvegarde restaurable avant tout reset.

`db:setup` ne supprime pas les schémas et convient au premier approvisionnement d'une base neuve. Sur une base existante, son seed reste destructif pour les lignes ciblées par le manifeste et son étape admin peut réinitialiser le mot de passe du compte indiqué. `ADMIN_PASSWORD` ou `ADMIN_PASSWORD_FILE` est requis par `db:reset:full` et `db:setup`. Pour une installation sans fichier `.env`, exporter les variables puis utiliser directement `pnpm exec tsx scripts/db-reset.ts` avec les options documentées par `pnpm exec tsx scripts/db-reset.ts --help`.

## pnpm db seed

```bash
pnpm db:seed
```

Exécute `scripts/seed.ts`, qui importe le runner `scripts/seed-manifest.ts` et le manifeste `src/database/data/manifest.ts`. Le script package charge explicitement `.env` via `tsx --env-file=.env`. Si les variables sont injectées ailleurs, utiliser `pnpm exec tsx scripts/seed.ts` dans le processus déjà configuré.

**Ce n'est pas un insert sans effet sur les lignes existantes.** Dans une transaction, le runner charge les jeux de données, parcourt le manifeste en ordre FK inverse, supprime les lignes qui correspondent aux clés naturelles des données (par défaut `id`, `slug`, `settingKey`, `sectionKey`, avec des exceptions déclarées dans le manifeste), puis réinsère les valeurs versionnées dans l'ordre du manifeste. `onConflictDoNothing()` n'intervient qu'après cette suppression ciblée ; il ne rend donc pas le seed non destructif.

Les lignes ciblées de `site_settings`, `cms_content`, des pages légales et d'autres tables du manifeste peuvent être remplacées par leur contenu versionné. Les lignes qui ne correspondent pas aux clés du manifeste ne sont pas supprimées par ce mécanisme. Avant une exécution en production : examiner `src/database/data/manifest.ts` et les fichiers de données concernés, sauvegarder la base, vérifier l'environnement/`DATABASE_URL`, puis planifier l'effet sur les personnalisations CMS. Ne pas utiliser comme opération de maintenance courante ni comme reset générique.

## pnpm db wait

```bash
pnpm db:wait
# DB_WAIT_MAX_ATTEMPTS=30, DB_WAIT_DELAY_MS=2000
```

Exécute `scripts/db-wait.ts` sans charger automatiquement `.env`. Le processus doit donc déjà recevoir `DATABASE_URL`, par export shell, `env_file` Compose ou configuration de service. Il teste `select 1` jusqu'à ce que PostgreSQL réponde. Il utilise `DB_WAIT_MAX_ATTEMPTS` tentatives et `DB_WAIT_DELAY_MS` entre deux essais, réussit dès la première réponse et échoue avec un code 1 après la dernière tentative.

## pnpm seed admin

```bash
pnpm seed:admin
# ADMIN_PASSWORD requis (ou ADMIN_PASSWORD_FILE)
```

Exécute `scripts/create-admin.ts`. Si l'adresse `ADMIN_EMAIL` n'existe pas, le script crée un compte avec le rôle `admin`. Si un utilisateur avec cette adresse existe déjà, le script met à jour son mot de passe, mais ne change pas son rôle. Il peut donc réinitialiser le mot de passe d'un utilisateur existant sans le promouvoir administrateur.

Le mot de passe doit contenir 12 à 128 caractères. Préférer `ADMIN_PASSWORD_FILE` ou l'environnement au passage d'un argument CLI. Vérifier l'adresse cible avant exécution en production. Le service Compose `seed-admin` a un garde supplémentaire : il ne lance le script que si `ADMIN_PASSWORD` est défini et qu'aucun compte ayant le rôle `admin` n'existe. L'alias du package charge `.env` ; pour une autre source de variables, exécuter directement `pnpm exec tsx scripts/create-admin.ts`.

## Catalogue des autres scripts de `package.json`

La table suivante décrit les autres commandes déclarées. La colonne CI indique si le workflow courant les utilise directement ; un script absent de la CI doit être essayé dans l'environnement correspondant avant toute annonce de validation.

| Commande | Script sous-jacent | Effet | Précondition / risque | CI |
|---|---|---|---|---|
| `pnpm dev` | `astro dev` | Lance le serveur de développement. | Variables de développement et base selon les parcours ouverts. Ne pas exposer comme serveur de production. | Utilisé pour les suites QA navigateur. |
| `pnpm build` | `astro build` | Construit l'artefact Node standalone par défaut ; avec `ASTRO_ADAPTER=vercel`, construit la cible Vercel. | Les cibles écrivent dans des répertoires distincts ; ne pas confondre artefact Node et artefact Vercel. | Build Node et build Vercel prévus dans le workflow après les étapes bloquantes. |
| `pnpm preview` | `astro preview` | Sert localement l'artefact construit pour une prévisualisation. | Exige un build préalable ; ce n'est pas un runtime hébergé. | Pas une étape distincte. |
| `pnpm start` | `node dist/server/entry.mjs` | Démarre l'artefact Node standalone. | Exige `pnpm build` Node, le fichier `dist/server/entry.mjs` et les variables runtime. | Le workflow utilise un smoke test du serveur construit plutôt que cette commande comme étape séparée. |
| `pnpm typecheck` | `tsc --noEmit -p tsconfig.ts7.json && node scripts/typecheck.mjs` | Vérifie les types TypeScript et les contrôles complémentaires du dépôt. | Ne remplace pas les tests d'intégration ni une vérification d'hébergement. | Appelé par `pnpm check`. |
| `pnpm i18n:check` | `tsx scripts/check-i18n.ts` | Vérifie la couverture et la cohérence des catalogues i18n. | Ajouter les clés dans toutes les locales du projet ; ne pas masquer une clé manquante par un fallback. | Appelé par `pnpm check`. |
| `pnpm check:contrast` | `tsx scripts/check-contrast.ts` | Vérifie les règles de contraste prévues par le dépôt. | Ne remplace pas une revue manuelle des états visuels complexes. | Appelé par `pnpm check`. |
| `pnpm check:module-contracts` | `tsx scripts/check-module-contracts.ts` | Vérifie les contrats d'organisation des modules. | À exécuter après déplacement ou ajout de fichiers dans `src/modules/`. | Appelé par `pnpm check`. |
| `pnpm check:docs` | `tsx scripts/check-docs.ts` | Vérifie les liens Markdown locaux, les ancres de titres et les fences équilibrées sur `docs/` et les documents racine ciblés. | Ne teste pas les liens externes, la vérité d'une procédure ni les liens contenus dans les blocs de code. | Étape dédiée du workflow et dernière étape de `pnpm check`. |
| `pnpm check:ops-docs` | `tsx scripts/check-ops-docs.ts` | Ancien contrôle lié à l'ancienne structure documentaire. | Legacy : non appelé par `pnpm check`. Ne le retirer qu'après confirmation de l'équivalence et validation du nouveau contrôle. | Pas appelé directement par le workflow actuel. |
| `pnpm check` | Typecheck, i18n, contraste, contrats modules, Vitest et `check:docs`. | Agrège les contrôles techniques et documentaires. | La CI doit d'abord passer l'audit de dépendances et `check:migrations` avant cette étape. | Appelé dans le workflow. |
| `pnpm db:generate` | `drizzle-kit generate` | Génère les migrations à partir du schéma Drizzle. | Vérifier le diff SQL, les snapshots et le journal ; une génération n'applique rien à la base. | Pas appelée comme étape indépendante. |
| `pnpm db:pull` | `drizzle-kit pull` | Introspecte la base configurée et génère localement une représentation du schéma. | Vérifier `DATABASE_URL` avant exécution ; la commande écrit des fichiers dans le dépôt. | Pas appelée. |
| `pnpm db:push` | `drizzle-kit push` | Synchronise directement le schéma avec la base cible sans le processus versionné de migrations. | À ne pas utiliser comme substitut improvisé aux migrations ni comme raccourci de production. | Pas appelée. |
| `pnpm db:studio` | `drizzle-kit studio` | Ouvre l'interface d'inspection et de manipulation Drizzle sur la base configurée. | Vérifier la cible et traiter l'interface comme un accès potentiellement modifiant des données. | Pas appelée. |
| `pnpm smtp:check` | `tsx --env-file=.env src/smtp/commands/smtp.check.ts` | Vérifie la configuration/provider puis tente l'envoi d'un email de test vers `SMTP_TEST_TO` ou l'adresse expéditeur. | Peut envoyer un vrai email. Avec `SMTP_PROVIDER=LOG`, le message est seulement journalisé ; il n'est pas délivré. Exige `.env`. | Pas appelée dans le workflow général. |
| `pnpm seed:blog` | `tsx --env-file=.env scripts/seed-manifest.ts` | Lance directement le même runner que `pnpm db:seed`. | Même effet destructif ciblé : suppression puis recréation de lignes du manifeste ; peut remplacer des éditions CMS correspondant aux clés naturelles. Contrôler le manifeste et la base cible avant exécution. | Pas appelée sous ce nom ; le workflow lance `pnpm db:seed`. |
| `pnpm test` | `node --env-file=.env ./node_modules/vitest/vitest.mjs run` | Exécute toute la suite Vitest. | Exige un fichier `.env` ; certains tests ont besoin des services déclarés dans le workflow, notamment PostgreSQL. | Appelé par `pnpm check`. |
| `pnpm test:unit` | `node --env-file=.env ./node_modules/vitest/vitest.mjs run tests/unit` | Exécute uniquement les tests unitaires. | Exige `.env` même si les tests ciblés n'utilisent pas tous la base. | Pas appelée séparément. |
| `pnpm test:integration` | `node --env-file=.env ./node_modules/vitest/vitest.mjs run tests/integration` | Exécute les tests d'intégration. | Préparer la base et les services attendus par les tests ; ne pas pointer vers une base de production. | Pas appelée séparément. |
| `pnpm test:watch` | `node --env-file=.env ./node_modules/vitest/vitest.mjs` | Lance Vitest en mode watch. | Outil de développement local, pas une preuve CI. Exige `.env`. | Pas appelée. |
| `pnpm qa:smoke` | `node --env-file=.env scripts/qa-smoke.mjs` | Vérifie les parcours HTTP smoke sur un serveur déjà démarré. | Configurer `QA_BASE_URL` et les credentials QA nécessaires ; ne pas utiliser une base ou un compte réels par erreur. | Appelé après démarrage du serveur QA. |
| `pnpm qa:browser` | `node --env-file=.env scripts/browser-smoke.mjs` | Exécute les vérifications de navigateur automatisées. | Exige un serveur joignable, Chrome et des credentials QA de test. | Appelé dans le workflow après démarrage du serveur. |
| `pnpm facturx:sample` | `tsx scripts/facturx-sample.ts` | Produit un échantillon du pipeline de facturation Factur-X pour contrôle. | Utiliser un environnement de test et les schémas/outils de validation attendus ; ne pas confondre un échantillon avec une facture légale émise. | Pas appelée comme étape indépendante. |

## Séquence de qualité recommandée

Pour une PR applicative, suivre l'ordre du workflow : installation lockfile, audit de dépendances, `pnpm check:migrations`, `pnpm check`, build Node, smoke test, puis build Vercel et validation Caddy selon les cibles concernées. Les contrôles QA qui nécessitent un serveur doivent utiliser les identifiants de test du workflow.

Les scripts listés dans `package.json` restent la source de vérité pour le nom et la commande sous-jacente. Ce catalogue documente les effets et risques observés ; il ne signifie pas que chaque commande est adaptée à chaque plateforme ou à la production.
