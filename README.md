# Les Rochers Blancs — Hôtel & Restaurant

Site web et back-office des **Les Rochers Blancs**, hôtel-restaurant au sommet du Semnoz (Haute-Savoie).

## Documentation

Commencez par [la carte documentaire](docs/README.md).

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
| Adaptateurs | Node standalone par défaut ; Vercel via `ASTRO_ADAPTER=vercel` |
| Styles | Tailwind CSS 4.3.5 + Starwind UI |
| Authentification | better-auth 1.7.30 |
| Base de données | PostgreSQL 17 via Drizzle ORM 0.45 |
| Conteneurs | Docker + Docker Compose v2 |
| i18n | FR, EN, AR (RTL), ZH |

Le démarrage local canonique, les variables à renseigner et les contrôles sont décrits dans [Démarrage du projet](docs/getting-started/README.md). Ne commitez jamais un fichier `.env` réel.

Les procédures de production sont définies dans les dossiers spécialisés. Un build CI ne constitue pas une preuve de fonctionnement sur un hébergeur réel.
