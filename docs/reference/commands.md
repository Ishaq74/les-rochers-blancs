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
| [`pnpm db:seed`](#pnpm-db-seed) | Insère les données de référence du manifeste. | Peut réinsérer des données supprimées dans le CMS. |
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

## pnpm db seed

```bash
pnpm db:seed
```

Exécute `scripts/seed.ts`, qui passe par `scripts/seed-manifest.ts` et le manifeste `src/database/data/manifest.ts`. Le script package charge explicitement `.env` via `tsx --env-file=.env`. Si les variables sont injectées ailleurs, utiliser `pnpm exec tsx scripts/seed.ts` dans le processus déjà configuré.

Le seed insère avec `onConflictDoNothing()` sur les clés naturelles. Le relancer ne remplace pas les lignes existantes, mais il réinsère celles qui ont été supprimées depuis `/admin`. Ce n'est pas une commande générique de remise à zéro du contenu éditorial.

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

## Autres commandes visibles dans `package.json`

La liste ci-dessous est un inventaire de navigation, pas une autorisation à exécuter chaque commande en production.

| Domaine | Commandes courantes | Usage |
|---|---|---|
| Développement | `pnpm dev`, `pnpm preview`, `pnpm start` | Serveur de développement, prévisualisation d'un build, démarrage de l'artefact Node compilé. |
| Build | `pnpm build`, `ASTRO_ADAPTER=vercel pnpm build` | Build Node par défaut ou artefact Vercel. |
| Qualité | `pnpm check`, `pnpm check:docs`, `pnpm check:migrations` | Typecheck, tests, contrats de modules, contrôle documentaire et validation des migrations sur base jetable. |
| Base | `pnpm db:generate`, `pnpm db:pull`, `pnpm db:studio` | Générer des migrations, introspecter le schéma ou ouvrir Drizzle Studio. Ne pas substituer `db:push` au processus versionné. |
| Email | `pnpm smtp:check` | Vérification du fournisseur email à partir de la configuration du processus. |
| Tests | `pnpm test`, `pnpm test:unit`, `pnpm test:integration`, `pnpm qa:smoke`, `pnpm qa:browser` | Suites automatisées et smoke tests ; vérifier les variables et services requis avant exécution. |

Les scripts listés dans `package.json` sont la source de vérité pour le nom et la commande sous-jacente. Ajouter ici une entrée opérationnelle détaillée uniquement lorsque ses préconditions, effets ou risques le justifient.
