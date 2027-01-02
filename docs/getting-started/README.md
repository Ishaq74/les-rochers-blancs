# Démarrage du projet

Ce parcours est destiné à une personne qui découvre le dépôt et veut lancer l'application localement. Les déploiements en production sont documentés séparément dans [Déploiement](../deployment/README.md).

## Prérequis

- Node.js 24.24.0 recommandé ; plage déclarée par `package.json` : `>=22.23.4 <25`.
- pnpm 12.29.0.
- PostgreSQL 17 local, ou Docker avec Docker Compose v2.

## Démarrage avec Node

1. Installer les dépendances et créer le fichier d'environnement local :

```bash
pnpm install --frozen-lockfile
cp .env.example .env
```

2. Renseigner au minimum `DATABASE_URL`, `BETTER_AUTH_SECRET`, `SITE_URL` et, pour le Postgres local fourni par Compose, `POSTGRES_PASSWORD`. Ne pas commiter le fichier `.env`.

3. Appliquer les migrations, vérifier la base, créer l'administrateur si nécessaire, puis démarrer :

```bash
pnpm db:migrate
pnpm db:check
pnpm seed:admin
pnpm dev
```

Le serveur de développement répond sur `http://localhost:4321` et l'administration sur `/admin`.

Le baseline n'est pas nécessaire sur une base neuve. Il est réservé à un schéma historique complet dont le journal Drizzle est vide ; lire [la référence de baseline](../reference/commands.md#pnpm-db-baseline) avant de l'utiliser. La commande `pnpm seed:admin` peut mettre à jour le mot de passe d'un utilisateur existant portant l'adresse configurée : ne la relancez pas comme une commande de routine.

## Démarrage avec Docker Compose

Compose démarre PostgreSQL local par défaut. Préparez `.env`, vérifiez les variables, puis :

```bash
docker compose up -d --build
docker compose ps
docker compose logs migrate
docker compose logs app
docker compose logs seed-admin
```

La stack utilise des volumes nommés pour les uploads et les documents de facturation. Le service de sauvegarde optionnel ne couvre que PostgreSQL ; il ne remplace pas une copie des fichiers persistants. Le bootstrap admin Compose présente un point de configuration non validé, décrit dans [le guide Compose VPS](../deployment/vps/docker-compose.md#bootstrap-administrateur-point-non-valide).

## Après le premier démarrage

- [Développement local détaillé](local-development.md)
- [Variables et configuration](../reference/runtime-configuration.md)
- [Commandes et scripts](../reference/commands.md)
- [Vérification CI et limites](../deployment/verification.md)
- [Glossaire du projet](../../GLOSSARY.md)
