# Les Rochers Blancs — Hôtel & Restaurant

Site web et back-office des **Les Rochers Blancs**, hôtel-restaurant au sommet du Semnoz (Haute-Savoie).

## Documentation

Commencez par [la carte documentaire](docs/README.md).

## Prérequis

- **Node.js 24.24.0** (plage déclarée par le dépôt : `>=22.23.4 <25`).
- **pnpm 12.29.0** (`packageManager` épinglé dans `package.json`).
- PostgreSQL 17 pour le développement local ; Docker Compose est disponible comme parcours alternatif dans [Démarrage local](docs/getting-started/README.md).

- [Démarrage local](docs/getting-started/README.md) — prérequis, première installation locale et Docker Compose.
- [Déploiement](docs/deployment/README.md) — comparaison et parcours VPS, Render et Vercel.
- [Opérations](docs/operations/README.md) — migrations, sauvegardes, incidents et contenus après mise en ligne.
- [Architecture et ADR](docs/architecture/README.md) — structure du code et décisions préservées.
- [Références](docs/reference/README.md) — variables et commandes transversales.
- [Recherche et sources](docs/research/README.md) — preuves primaires et recherches datées.

## Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | Astro 7.5.2 en SSR |
| Adaptateurs | `@astrojs/node` pour le serveur standalone par défaut ; `@astrojs/vercel` via `ASTRO_ADAPTER=vercel` |
| Styles | Tailwind CSS 4.3.5 + Starwind UI |
| Authentification | better-auth 1.7.30 |
| Base de données | PostgreSQL 17 via Drizzle ORM 0.45 |
| Conteneurs | Docker + Docker Compose v2 |
| i18n | FR, EN, AR (RTL), ZH |

## Cibles de build

Le dépôt produit deux artefacts distincts ; ne les mélangez pas :

- **Node standalone** : `pnpm build` utilise `@astrojs/node` et produit `dist/server/entry.mjs`. Le smoke test local se lance avec `node scripts/prod-smoke.mjs`.
- **Vercel SSR** : `ASTRO_ADAPTER=vercel pnpm build` utilise `@astrojs/vercel` et produit `dist-vercel`.

Voir [Vérification des builds](docs/deployment/verification.md), [VPS](docs/deployment/vps/README.md) et [Vercel](docs/deployment/vercel/README.md) pour les limites de chaque cible.

Le démarrage local canonique, les variables à renseigner et les contrôles sont décrits dans [Démarrage du projet](docs/getting-started/README.md). Ne commitez jamais un fichier `.env` réel.

Les procédures de production sont définies dans les dossiers spécialisés. Un build CI ne constitue pas une preuve de fonctionnement sur un hébergeur réel.
