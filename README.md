# Les Rochers Blancs — Hôtel & Restaurant

Site web et back-office du **Les Rochers Blancs**, hôtel-restaurant au sommet du Semnoz (Haute-Savoie).

## Documentation

Commencez par [l'index documentaire](docs/README.md).

- [Déploiement](docs/deployment/README.md) — VPS Linux/IONOS, Docker Compose, Render et Vercel.
- [Exploitation et maintenance](docs/operations/index.md) — migrations, sauvegardes, incidents et contenus.
- [Architecture](docs/architecture/target-structure.md) et [décisions (ADR)](docs/adr/README.md).
- [Recherche et sources](docs/research/README.md) — éléments de preuve, pas des procédures opératoires.

Le README conserve les instructions de développement local. Les procédures de production ont leur source canonique dans `docs/deployment/` ; elles ne sont pas dupliquées ici.

## Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | Astro 7.5.2 en SSR |
| Adaptateurs | Node standalone par défaut ; Vercel via `ASTRO_ADAPTER=vercel` |
| Styles | Tailwind CSS 4.3.5 + Starwind UI |
| Authentification | better-auth 1.7.30 |
| Base de données | PostgreSQL 17 via Drizzle ORM 0.45 |
| Conteneurs | Docker + Docker Compose v2 |
| i18n | FR, EN, AR (RTL), ZH |

## Prérequis

- Node.js 24.24.0 recommandé ; plage déclarée : `>=22.23.4 <25`.
- pnpm 12.29.0.
- PostgreSQL 17 local, ou Docker avec Compose v2.

Les variables sont documentées dans [`.env.example`](.env.example). Ne commitez jamais un fichier `.env` réel.

## Démarrage local avec Node

```bash
pnpm install --frozen-lockfile
cp .env.example .env
# Éditer .env : DATABASE_URL, BETTER_AUTH_SECRET, SITE_URL, POSTGRES_PASSWORD si besoin.

pnpm db:migrate
pnpm db:check
pnpm seed:admin
pnpm dev
```

Le serveur de développement est disponible sur `http://localhost:4321` et le back-office sur `http://localhost:4321/admin`.

Le baseline n'est pas nécessaire sur une base neuve. Il est réservé à un schéma historique complet dont le journal Drizzle est vide ; lire [la référence baseline](docs/operations/reference/pnpm-db-baseline.md) avant de l'utiliser.

Le script `pnpm seed:admin` peut mettre à jour le mot de passe d'un utilisateur existant portant l'adresse configurée. Ne le relancez pas comme une commande de routine.

## Démarrage local avec Docker Compose

Le service PostgreSQL local démarre par défaut avec la stack :

```bash
cp .env.example .env
# Remplacer les valeurs locales et définir POSTGRES_PASSWORD.
docker compose up -d --build
docker compose ps
docker compose logs migrate
docker compose logs app
docker compose logs seed-admin
```

Compose attend PostgreSQL, applique les migrations, démarre l'application puis lance le bootstrap admin si les conditions sont réunies. Les uploads et documents de facturation utilisent des volumes nommés. Le service de sauvegarde optionnel ne couvre que PostgreSQL : voir [Sauvegarder et restaurer](docs/operations/guides/sauvegarder-et-restaurer.md).

## Commandes de développement

```bash
pnpm dev
pnpm check
pnpm check:migrations
pnpm build
pnpm test
```

Le build sans variable produit le serveur Node standalone. La cible Vercel se construit avec `ASTRO_ADAPTER=vercel pnpm build`. Le succès du build Vercel ne valide pas à lui seul un runtime hébergé ; voir [Vérification](docs/deployment/verification.md).

## Sécurité et production

- Utilisez un `BETTER_AUTH_SECRET` aléatoire d'au moins 32 caractères.
- Définissez `SITE_URL` comme origine HTTPS publique en production.
- Configurez un fournisseur email réel pour les flux qui envoient des messages ; le mode `LOG` ne délivre aucun email.
- Sauvegardez PostgreSQL et les fichiers persistants séparément, puis testez la restauration.
- Ne présentez pas un build CI comme la preuve d'un déploiement réel.

Les parcours opératoires et les limites sont dans [Déploiement](docs/deployment/README.md) et [Opérations](docs/operations/index.md).