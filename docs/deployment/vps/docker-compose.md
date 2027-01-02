# VPS — Docker Compose

## Statut de qualification

| Contrôle | État connu |
|---|---|
| Référence documentaire | Configuration Compose du commit de référence audité `d9ac65dfb2a4`, le 29 décembre 2026. |
| Branche/commit démarré sur hôte de test | Aucun démarrage complet de la stack sur un hôte jetable n'est consigné. |
| Build | Le workflow ne construit pas les images Docker de cette stack. |
| Runtime | PostgreSQL, migration one-shot, app, Caddy, bootstrap admin et health checks non testés ensemble. |
| Services externes | SMTP réel et sauvegarde hors hôte à configurer et tester. |
| Sauvegarde/restauration | Le service `backup` ne sauvegarde que PostgreSQL ; uploads et factures nécessitent une stratégie séparée. Aucun restore complet n'est déclaré réussi. |
| Limites restantes | Le bootstrap admin Compose peut échouer faute de montage du fichier `.env` dans le service ; voir l'avertissement ci-dessous. |

Le fichier [`docker-compose.yml`](../../../docker-compose.yml) décrit une stack locale/monohôte : PostgreSQL 17, migrations one-shot, application Node, Caddy et un service de sauvegarde optionnel.

## Services et séquence de démarrage

- `db` : PostgreSQL 17, volume `pgdata`.
- `migrate` : construit la cible Docker `migrate`, attend PostgreSQL, lance baseline puis migrations. Ce service monte explicitement `.env` dans `/app/.env`.
- `app` : exécute la cible `runtime`, attend la fin réussie de la migration et monte les volumes d'uploads et de factures.
- `seed-admin` : service one-shot après l'application, avec un garde qui teste la présence d'un rôle admin et `ADMIN_PASSWORD`.
- `proxy` : Caddy, exposant les ports 80 et 443.
- `backup` : profil optionnel qui exécute `pg_dump` et garde 30 jours de fichiers SQL compressés.

## Premier démarrage

1. Installez Docker Engine et Docker Compose v2.
2. Créez `.env` à partir de [`.env.example`](../../../.env.example).
3. Remplissez `POSTGRES_PASSWORD`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `SITE_URL`, les variables email et les données de facturation nécessaires.
4. Définissez `ADMIN_PASSWORD` uniquement pour le bootstrap initial et vérifiez que `ADMIN_EMAIL` ne correspond pas à un compte utilisateur ordinaire existant.
5. Démarrez la stack :

```bash
docker compose up -d --build
docker compose ps
docker compose logs migrate
docker compose logs app
docker compose logs seed-admin
```

La stack démarre PostgreSQL local par défaut. Ne supposez pas qu'un `DATABASE_URL` distant arrête automatiquement le service `db` : le Compose local continue à démarrer le conteneur PostgreSQL.

### Bootstrap administrateur : point non validé

Le service `seed-admin` déclare `env_file: .env`, qui injecte les variables dans le conteneur, mais contrairement au service `migrate` il ne monte pas le fichier dans `/app/.env`. Or l'alias `pnpm seed:admin` exécute `tsx --env-file=.env scripts/create-admin.ts`.

La documentation Node indique qu'un `--env-file` absent provoque une erreur. La CLI tsx accepte les options runtime Node. Le bootstrap automatique peut donc échouer dans la configuration Compose actuelle. Le workflow CI ne construit pas ni ne démarre cette stack ; ce scénario n'a pas été validé par un test Compose réel.

**Contournement manuel après démarrage de la stack :** vérifiez d'abord qu'aucun administrateur n'existe et que l'adresse `ADMIN_EMAIL` n'appartient pas déjà à un compte ordinaire, puis lancez le script directement dans le conteneur one-shot. Cette invocation utilise l'environnement injecté et n'essaie pas de charger un fichier `.env` :

```bash
docker compose run --rm --entrypoint sh seed-admin -c 'pnpm exec tsx scripts/create-admin.ts'
```

Cette commande contourne le garde `ADMIN_COUNT` du wrapper Compose. Ne l'exécutez donc qu'après avoir contrôlé la base et la valeur de `ADMIN_EMAIL`. Le script crée un compte admin si cette adresse est absente ; s'il trouve un utilisateur à cette adresse, il met à jour son mot de passe sans changer son rôle.

Correction durable à prévoir dans le fichier Compose : monter `.env` en lecture seule dans `/app/.env` pour `seed-admin`, ou remplacer son alias package par une invocation directe de `scripts/create-admin.ts`. Cette refonte documentaire ne modifie pas le fichier Compose.

## Mise à jour

```bash
git pull --ff-only
docker compose up -d --build
docker compose ps
docker compose logs migrate
docker compose logs app
```

Avant une migration de production, sauvegardez aussi les volumes applicatifs. Vérifiez l'état de `migrate` avant de redémarrer l'application.

## Sauvegarde

```bash
docker compose --profile backup run --rm backup
```

Attention : ce service sauvegarde uniquement la base PostgreSQL dans `./backups`. Il ne sauvegarde pas `uploads_data`, `invoices_data`, `pgdata` à l'état brut, ni les volumes Caddy. Ajoutez une sauvegarde distincte des fichiers utilisateurs et des documents de facturation, et copiez les exports hors du VPS.

## Base PostgreSQL managée

Le Compose démarre `db` sans profil. Le remplacer par une base distante demande une surcharge Compose explicite qui retire le service local et ses dépendances. Le dépôt ne fournit pas de fichier de surcharge de production prêt à l'emploi ; l'ancien README contient un exemple avec `!reset`, qui exige Compose 2.24 ou plus.

Avant d'utiliser une base managée, préparez et validez cette surcharge séparément. Ne désactivez pas `db` sans avoir vérifié les dépendances de `migrate`, `app` et `seed-admin`.

## Vérifications non couvertes par la CI

La CI valide le Caddyfile, mais ne construit pas la stack Docker Compose complète. Avant production, exécutez `docker compose config`, construisez les images, démarrez la stack sur un hôte de test et vérifiez migrations, volumes, health checks, Caddy, emails, bootstrap admin et restauration.

Références : [Node.js CLI — --env-file](https://nodejs.org/download/release/v24.24.0/docs/api/cli.html#--env-filefile) et [tsx CLI](https://tsx.hirok.io/node-enhancement).