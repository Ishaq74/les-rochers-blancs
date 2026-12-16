# Learn — base, déploiement et maintenance

Cette page présente les concepts de l'exploitation en production. Chaque section part d'un problème concret et donne sa solution.

## Origine publique

Le build Docker ne connaît pas l'origine publique. Les variables d'environnement ne sont injectées qu'au runtime par Render.

`getDeploymentConfig()` lit [`SITE_URL`](reference/SITE_URL.md) en premier. Quand cette variable est absente, il retombe sur `BETTER_AUTH_URL`. Toutes les pages sont en SSR : l'origine est résolue au runtime, et non au build. `astro.config.mjs` accepte un `site` absent au build.

```text
# Valeurs injectées au runtime par Render :
BETTER_AUTH_URL=https://les-rochers-blancs.onrender.com
# SITE_URL est absent
```

L'origine résolue construit les URL canoniques. Elle sert ensuite au déploiement. Voir [Base managée Render](#base-managee-render) et le guide [Déployer sur Render](guides/deployer-sur-render.md).

## Base managée Render

La production doit utiliser une base PostgreSQL managée. Le dépôt ne contient aucun `render.yaml` : tout est configuré dans le tableau de bord Render.

L'image est construite depuis `Dockerfile`. `.dockerignore` exclut `.env` et `.env.*`, donc `.env.render` n'entre jamais dans l'image ; c'est voulu et correct. La couche base lit [`DATABASE_URL`](reference/DATABASE_URL.md) au runtime. L'image runtime fixe `NODE_ENV=production`.

```text
# Dans le tableau de bord Render, sans fichier render.yaml :
#   Build : Dockerfile
#   Variables : .env.render (jamais copié dans l'image)
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DBNAME>?sslmode=require
```

Une base distante exige une décision TLS. Voir [TLS de la base](#tls-de-la-base) et le guide [Déployer sur Render](guides/deployer-sur-render.md).

## TLS de la base

Une base distante doit parler TLS. Une base locale peut rester en TCP clair.

`resolveSsl()` est défini dans `src/core/deployment-config.ts`. Un `sslmode` explicite dans [`DATABASE_URL`](reference/DATABASE_URL.md) gagne toujours, puis vient [`PGSSLMODE`](reference/PGSSLMODE.md). La valeur `disable` coupe le TLS ; `require`, `verify-ca` et `verify-full` l'activent. Les hôtes loopback et l'hôte `db` restent sans TLS même en production. Les autres hôtes distants passent en TLS seulement si `NODE_ENV=production`. Toute autre valeur est rejetée. Sans `DATABASE_URL` au build, la résolution est différée.

```text
# Priorité : sslmode de l'URL, puis PGSSLMODE
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DBNAME>?sslmode=require
PGSSLMODE=disable   # ignoré ici : l'URL gagne
```

Le mode TLS est figé au runtime. La chaîne de migration vient ensuite. Voir [Migration Drizzle](#migration-drizzle) et le guide [Vérifier la base Render](guides/verifier-la-base-render.md).

## Migration Drizzle

Une base managée met du temps à démarrer. Les migrations doivent attendre la base, puis s'appliquer dans l'ordre.

La chaîne est [`pnpm db:wait`](reference/pnpm-db-wait.md), puis [`pnpm db:baseline`](reference/pnpm-db-baseline.md), puis [`pnpm db:migrate`](reference/pnpm-db-migrate.md). [`pnpm db:wait`](reference/pnpm-db-wait.md) utilise [`DB_WAIT_MAX_ATTEMPTS`](reference/DB_WAIT_MAX_ATTEMPTS.md) tentatives et [`DB_WAIT_DELAY_MS`](reference/DB_WAIT_DELAY_MS.md) entre deux essais. [`pnpm check:migrations`](reference/pnpm-check-migrations.md) applique chaque fichier `drizzle/*.sql` sur une base jetable, puis la supprime ; la CI lance cette vérification.

```text
pnpm db:wait && pnpm db:baseline && pnpm db:migrate
```

Le baseline ne s'applique qu'à un schéma existant complet. Voir [Baseline d'un schéma existant](#baseline-dun-schema-existant) et le guide [Appliquer une migration](guides/appliquer-une-migration.md).

## Baseline d'un schéma existant

Une base déjà remplie n'a pas de journal Drizzle. Il faut marquer les migrations comme appliquées sans écraser les tables.

[`pnpm db:baseline`](reference/pnpm-db-baseline.md) ne le fait que si toutes les tables attendues du journal `drizzle/meta/_journal.json` existent. Sinon il refuse et n'écrit rien. Sur une base vide, il ne fait rien et [`pnpm db:migrate`](reference/pnpm-db-migrate.md) applique toutes les migrations.

```text
# Schéma public non vide :
#   toutes les tables du journal présentes -> baseline accepté
#   une table manquante                    -> refus, rien n'est écrit
```

Une fois le schéma en place, la base peut être peuplée. Voir [Seed et compte admin](#seed-et-compte-admin) et le guide [Appliquer une migration](guides/appliquer-une-migration.md).

## Seed et compte admin

Une base neuve n'a ni contenu de démonstration ni compte administrateur.

[`pnpm db:seed`](reference/pnpm-db-seed.md) suit le manifeste `src/database/data/manifest.ts` et insère avec `onConflictDoNothing()` sur les clés naturelles. Le relancer est sans effet sur les lignes existantes, mais il réinsère les lignes supprimées depuis `/admin`. [`pnpm seed:admin`](reference/pnpm-seed-admin.md) crée le premier admin seulement si `ADMIN_PASSWORD` est défini et qu'aucun admin n'existe. Le service `seed-admin` de Compose passe également si un admin existe déjà.

```text
pnpm db:seed
pnpm seed:admin   # ADMIN_PASSWORD défini et aucun admin existant
```

Le compte admin permet de corriger le contenu. Voir le guide [Renseigner les mentions légales](guides/renseigner-les-mentions-legales.md).

## Limitation de débit PostgreSQL

En production, les compteurs de limitation de débit doivent être partagés entre les requêtes.

L'image Docker runtime fixe `NODE_ENV=production`. Ce mode fait passer les compteurs de limitation de débit en PostgreSQL au lieu de la mémoire. Il limite aussi les origines de confiance à l'origine publique.

```text
# Dans l'image runtime (Dockerfile) :
NODE_ENV=production
# -> compteurs PostgreSQL, origines de confiance = origine publique
```

Ces compteurs vivent dans la base. Leur état se vérifie avec le reste. Voir [Santé et observation](#sante-et-observation) et le guide [Vérifier la base Render](guides/verifier-la-base-render.md).

## Santé et observation

Après la mise en ligne, il faut savoir si l'application et la base répondent.

[`pnpm db:check`](reference/pnpm-db-check.md) vérifie la connectivité, la base courante, l'utilisateur courant et le nombre de tables du schéma `public`. `GET /api/health` renvoie `{"status":"ok"}`. Il n'y a ni APM ni suivi d'erreurs centralisé : la télémétrie Astro et le notificateur de mise à jour pnpm sont désactivés. La surveillance repose sur les logs Render, sur `/api/health` et sur des contrôles `curl -I`.

```text
pnpm db:check
curl -I https://<ORIGINE_PUBLIQUE>/api/health
```

Une correction de contenu ne passe pas par une édition manuelle de la base. Voir [Contenu légal dans le CMS](#contenu-legal-dans-le-cms) et le guide [Corriger en production](guides/corriger-en-production.md).

## Contenu légal dans le CMS

Les mentions légales, les chambres et les menus doivent être corrigés sans toucher aux fichiers de seed.

Ces contenus se corrigent dans `/admin`. Les changements de schéma passent par des migrations Drizzle commitées ; on ne modifie jamais les tables de production à la main. La confirmation des valeurs légales reste une porte avant la mise en ligne, décrite dans le [README](../../README.md).

```text
# Dans /admin : modifier les mentions légales, puis enregistrer.
# Aucune édition manuelle des tables de production.
```

La procédure complète est dans le guide [Renseigner les mentions légales](guides/renseigner-les-mentions-legales.md).
