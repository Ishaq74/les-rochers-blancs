# VPS — Docker Compose

Le fichier [`docker-compose.yml`](../../../docker-compose.yml) décrit une stack locale/monohôte : PostgreSQL 17, migrations one-shot, application Node, Caddy et un service de sauvegarde optionnel.

## Services et séquence de démarrage

- `db` : PostgreSQL 17, volume `pgdata`.
- `migrate` : construit la cible Docker `migrate`, attend PostgreSQL, lance baseline puis migrations.
- `app` : exécute la cible `runtime`, attend la fin réussie de la migration et monte les volumes d'uploads et de factures.
- `seed-admin` : s'exécute après l'application et uniquement si `ADMIN_PASSWORD` est défini et qu'aucun compte avec rôle admin n'existe.
- `proxy` : Caddy, exposant les ports 80 et 443.
- `backup` : profil optionnel qui exécute `pg_dump` et garde 30 jours de fichiers SQL compressés.

## Premier démarrage

1. Installez Docker Engine et Docker Compose v2.
2. Créez `.env` à partir de [`.env.example`](../../../.env.example).
3. Remplissez `POSTGRES_PASSWORD`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `SITE_URL`, les variables email et les données de facturation nécessaires.
4. Définissez `ADMIN_PASSWORD` uniquement pour le bootstrap initial et utilisez une adresse qui ne correspond pas déjà à un compte non administrateur.
5. Démarrez la stack :

```bash
docker compose up -d --build
docker compose ps
docker compose logs migrate
docker compose logs app
docker compose logs seed-admin
```

La stack démarre PostgreSQL local par défaut. Ne supposez pas qu'un `DATABASE_URL` distant arrête automatiquement le service `db` : le Compose local continue à démarrer le conteneur PostgreSQL.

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

La CI valide le Caddyfile, mais ne construit pas la stack Docker Compose complète. Avant production, exécutez `docker compose config`, construisez les images, démarrez la stack sur un hôte de test et vérifiez migrations, volumes, health checks, Caddy, emails et restauration.