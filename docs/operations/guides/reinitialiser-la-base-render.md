# Réinitialiser la base Render pour un pre-live

Ce guide recrée la base PostgreSQL de Render à vide, puis rejoue exactement le code déployé : migrations, seed et compte admin. Il aboutit à une base synchronisée avec `main`, sans donnée héritée d'un test.

## Ce que ça suppose

[Base managée Render](../learn.md#base-managee-render), [Migration Drizzle](../learn.md#migration-drizzle), [Seed et compte admin](../learn.md#seed-et-compte-admin) et [Santé et observation](../learn.md#sante-et-observation).

**Toute donnée créée dans `/admin` est perdue.** Le seed ne réinsère que ses propres lignes. Ne lancez ce guide que si la base actuelle ne contient rien à garder.

## Étapes

1. Arrêtez l'application sur Render, ou passez en maintenance. Aucune écriture ne doit arriver pendant l'opération. Faites un dump de la base actuelle avant de la détruire. [Base managée Render](../learn.md#base-managee-render).

2. Vérifiez la cible sans rien modifier. Le script lit `.env.render` et n'affiche que le nom de la base, jamais les identifiants.

   ```text
   npx tsx scripts/render-db-reset.ts --dry-run
   ```

3. Vérifiez l'état actuel en lecture seule avec [`pnpm db:check`](../reference/pnpm-db-check.md).

   ```text
   # DATABASE_URL doit venir de .env.render
   npx tsx --env-file=.env.render scripts/db-check.ts
   ```

4. Recréez la base vide. Sans `--confirm`, le script refuse d'agir. Si l'utilisateur Render n'a pas le droit de supprimer/créer une base, faites cette étape dans le tableau de bord Render. [Base managée Render](../learn.md#base-managee-render).

   ```text
   npx tsx scripts/render-db-reset.ts --confirm
   ```

5. Rejouez les migrations sur la base neuve. Le baseline n'est pas nécessaire : [`pnpm db:baseline`](../reference/pnpm-db-baseline.md) ne fait rien sur une base vide. [`pnpm db:migrate`](../reference/pnpm-db-migrate.md) applique les fichiers `drizzle/*.sql` dans l'ordre.

   ```text
   # DATABASE_URL doit venir de .env.render
   pnpm exec drizzle-kit migrate
   ```

6. Rejouez le seed, puis créez le compte admin. [`pnpm db:seed`](../reference/pnpm-db-seed.md) insère avec `onConflictDoNothing()` ; [`pnpm seed:admin`](../reference/pnpm-seed-admin.md) ne crée le premier admin que si `ADMIN_PASSWORD` est défini et qu'aucun admin n'existe. [Seed et compte admin](../learn.md#seed-et-compte-admin).

   ```text
   npx tsx --env-file=.env.render scripts/seed.ts
   npx tsx --env-file=.env.render scripts/create-admin.ts
   ```

7. Redéployez ou redémarrez l'application sur Render pour renouveler les pools de connexion. Vérifiez ensuite `/api/health` et l'origine publique. [Santé et observation](../learn.md#sante-et-observation).

   ```text
   curl -I https://<ORIGINE_PUBLIQUE>/api/health
   curl -s  https://<ORIGINE_PUBLIQUE>/api/health
   ```

8. Confirmez les valeurs légales et la validation Caddy, qui restent des portes avant la mise en ligne effective. Le détail est dans le [README](../../../README.md).

## Résultat complet

```text
# 1. gel des écritures + dump
npx tsx scripts/render-db-reset.ts --dry-run
npx tsx --env-file=.env.render scripts/db-check.ts
npx tsx scripts/render-db-reset.ts --confirm

# 2. rejeu de main sur une base vide
pnpm exec drizzle-kit migrate
npx tsx --env-file=.env.render scripts/seed.ts
npx tsx --env-file=.env.render scripts/create-admin.ts

# 3. redéploiement Render + vérification
curl -s https://<ORIGINE_PUBLIQUE>/api/health
```

La base est vide puis reconstruite depuis les migrations et le seed de `main`. Aucune donnée d'un test précédent ne subsiste. Le code peut revenir en arrière via l'historique Render ; la base, non, sauf correctif vers l'avant ou restauration testée.
