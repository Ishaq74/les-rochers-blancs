# Développement local

## Installation

Le dépôt utilise Node.js 24.24.0 et pnpm 12.29.0. La plage Node autorisée est définie dans `package.json`. Utilisez le lockfile :

```bash
pnpm install --frozen-lockfile
cp .env.example .env
```

Le fichier `.env.example` est le catalogue des variables et des exemples. Remplacez les valeurs locales, notamment le mot de passe PostgreSQL et le secret d'authentification ; ne réutilisez jamais les secrets locaux en production.

## Base PostgreSQL

Deux modes sont possibles : PostgreSQL local ou le service `db` de Docker Compose. Compose démarre ce service par défaut. La variable `DATABASE_URL` doit correspondre au serveur réellement utilisé.

Pour initialiser une base neuve :

```bash
pnpm db:migrate
pnpm db:check
```

Le baseline n'est pas requis pour une base vide. Ne l'utilisez que pour un schéma historique complet dont le journal de migrations est vide. Voir [`pnpm db:baseline`](../reference/commands.md#pnpm-db-baseline).

## Serveur de développement

```bash
pnpm dev
```

Astro expose le serveur de développement sur le port local configuré par le projet. Le back-office est disponible à `/admin`.

## Contrôles utiles

```bash
pnpm check
pnpm check:docs
pnpm check:migrations
pnpm build
```

Le contrôle de migrations utilise une base jetable. Les builds Node et Vercel ont des périmètres différents ; voir [Vérification du déploiement](../deployment/verification.md).

## Données de seed et compte administrateur

Les données de référence proviennent de `src/database/data/manifest.ts`. Un seed n'est pas une remise à zéro du contenu éditorial. L'édition habituelle se fait dans le CMS. La commande de bootstrap admin peut mettre à jour le mot de passe d'un utilisateur existant ; vérifier l'adresse cible avant de l'exécuter.

Voir [Données de référence et seed](../operations/concepts/reference-data-and-seed.md) et [Compte administrateur](../operations/concepts/account-administration.md).
