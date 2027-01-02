> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `docs/operations/learn.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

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

## Cible de build

Un dépôt ne produit pas un artefact universel : chaque hôte attend sa forme de sortie.

Le projet choisit son adaptateur au moment du build avec [`ASTRO_ADAPTER`](reference/ASTRO_ADAPTER.md). Sans variable, le build Node standalone produit un serveur exécutable sur un VPS, Docker ou Render. Avec `vercel`, le build produit l'artefact attendu par Vercel. Les deux chemins sont vérifiés en CI.

```text
pnpm build                        # cible Node
ASTRO_ADAPTER=vercel pnpm build   # cible Vercel
```

Ce choix ouvre les guides [Déployer sur un VPS IONOS](guides/deployer-sur-vps-ionos.md) et [Déployer sur Vercel](guides/deployer-sur-vercel.md).

## Configuration du runtime

Le même code tourne avec des valeurs différentes selon l'hôte.

Les valeurs sensibles et l'origine publique sont lues à l'exécution, pas écrites dans l'image. L'origine publique est décrite dans [Origine publique](#origine-publique). Le port, l'hôte d'écoute et le dossier d'upload ont leur foyer dans [`PORT`](reference/PORT.md), [`HOST`](reference/HOST.md) et [`UPLOADS_DIR`](reference/UPLOADS_DIR.md).

```text
# Valeurs à fournir à l'hôte, jamais dans l'image.
DATABASE_URL=...
BETTER_AUTH_SECRET=...
SITE_URL=https://<ORIGINE_PUBLIQUE>
```

Le guide [Déployer sur un VPS IONOS](guides/deployer-sur-vps-ionos.md) montre où ces valeurs sont lues.

## Supervision d'un serveur

Sur un VPS, un processus qui meurt doit redémarrer sans intervention.

Un service systemd porte la commande de démarrage, le répertoire de travail et les variables du runtime. Le redémarrage automatique et les journaux sont examinés dans [Santé et observation](#sante-et-observation).

```text
# Dans l'unité systemd : ExecStart, WorkingDirectory, Environment, Restart.
# Lecture des journaux : journalctl -u <SERVICE>
```

Le guide [Déployer sur un VPS IONOS](guides/deployer-sur-vps-ionos.md) donne l'unité complète.

## Stockage persistant

Les fichiers envoyés depuis l'administration doivent survivre à un redéploiement.

Le dossier est défini par [`UPLOADS_DIR`](reference/UPLOADS_DIR.md). Sur un VPS, il pointe vers un répertoire du serveur ; sur une plateforme sans serveur, le stockage local est éphémère et un stockage externe est nécessaire.

```text
UPLOADS_DIR=/srv/les-rochers-blancs/uploads
```

Voir la [cible de build](#cible-de-build) pour le lien entre plateforme et stockage.

## Plateforme sans serveur

Certaines plateformes n'ont pas de processus à superviser.

Sur Vercel, l'adaptateur prépare la sortie et la plateforme exécute les fonctions à la demande. Les variables sont définies au niveau du projet, le health check reste un contrôle public et le stockage local n'est pas persistant.

```text
ASTRO_ADAPTER=vercel pnpm build
```

Ce concept est mis en pratique dans le guide [Déployer sur Vercel](guides/deployer-sur-vercel.md).
