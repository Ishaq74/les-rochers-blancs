# Migrations Drizzle sur Render

Le service Docker de l'application utilise la cible `runtime` comme image d'exécution. Cette cible copie `dist`, les dépendances de production et `package.json`, mais pas `drizzle/`, `drizzle.config.ts`, les scripts ni `drizzle-kit`.

La cible Docker `migrate` contient ces ressources, et le fichier Compose local l'utilise pour le service one-shot `migrate`. Le service Render ne sélectionne pas automatiquement cette cible simplement parce que le Dockerfile contient un stage nommé `migrate`.

## Procédure opérationnelle documentée

1. Vérifiez que le commit qui doit être déployé contient toutes les migrations attendues.
2. Depuis une machine d'administration, installez les dépendances avec `pnpm install --frozen-lockfile`.
3. Fournissez la chaîne `DATABASE_URL` Render à l'environnement de ce processus.
4. Exportez `DATABASE_URL` et les autres variables nécessaires dans le processus, puis exécutez `pnpm db:wait`, `pnpm exec tsx scripts/db-baseline.ts`, `pnpm exec drizzle-kit migrate` et `pnpm exec tsx scripts/db-check.ts`.
5. En cas d'échec, ne lancez pas le déploiement applicatif et n'essayez pas de contourner le journal Drizzle par un `push` manuel.
6. Déployez l'application seulement après validation de la base.

Les scripts `db:baseline` et `db:check` définis dans `package.json` chargent explicitement `.env`; pour un fichier `.env.render`, appelez les scripts TS directement après avoir exporté les variables. Le fichier doit être shell-compatible et protégé, ou les valeurs doivent être injectées par un gestionnaire de secrets. Les commandes doivent être lancées depuis le commit exact dont le code est déployé. Ne copiez jamais la chaîne de connexion dans les logs.

## Pourquoi ne pas utiliser aveuglément Pre-Deploy

Render exécute la commande Pre-Deploy sur une instance séparée et ne lui donne pas accès au disque persistant du service. Le runtime de ce dépôt ne contient pas les outils Drizzle. Il n'est donc pas démontré que `pnpm db:migrate` puisse fonctionner dans cette image. Ne configurez pas cette commande dans Render tant que l'image et le contexte d'exécution n'ont pas été modifiés puis testés explicitement.

Références : [Dockerfile](../../../Dockerfile), [docker-compose.yml](../../../docker-compose.yml), [Render deploys](https://render.com/docs/deploys), [PostgreSQL et migrations communes](../shared/database-and-migrations.md).