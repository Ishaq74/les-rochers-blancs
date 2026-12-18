# Vérification

Ces commandes sont celles du dépôt, telles qu'écrites dans [package.json](../../package.json) et [check.yml](../../.github/workflows/check.yml). Aucune commande n'est inventée.

## Commandes locales

| Commande | Ce que ça prouve | Source |
| --- | --- | --- |
| `pnpm audit --audit-level moderate` | Aucune vulnérabilité connue de niveau modéré ou supérieur dans l'arbre des dépendances. Exécuté en CI. | [check.yml](../../.github/workflows/check.yml) |
| `pnpm check:migrations` | Applique chaque fichier `drizzle/*.sql` sur une base jetable, puis la supprime. Vérifie que les migrations sont applicables. | [package.json](../../package.json), [learn.md](../operations/learn.md#migration-drizzle), [check.yml](../../.github/workflows/check.yml) |
| `pnpm check` | Chaîne complète : `typecheck`, `i18n:check`, `check:contrast`, `check:module-contracts`, `test` et `check:ops-docs`. | [package.json](../../package.json) |
| `pnpm build` | Construit le serveur de production avec Astro (`astro build`). Produit `dist/server/entry.mjs`, requis par le smoke test. | [package.json](../../package.json), [prod-smoke.mjs](../../scripts/prod-smoke.mjs) |
| `node scripts/prod-smoke.mjs` | Démarre le serveur construit, attend `/api/health`, puis vérifie pages, sitemap, robots, en-têtes de sécurité et texte du `Caddyfile`. Commande utilisée en CI, ce n'est pas un script `package.json`. | [check.yml](../../.github/workflows/check.yml), [prod-smoke.mjs](../../scripts/prod-smoke.mjs) |

Le script `check:ops-docs` existe dans [package.json](../../package.json) et fait partie de `pnpm check`.

L'ordre de la CI est : `pnpm check:migrations`, `pnpm check`, `pnpm build`, migrations appliquées, seed, puis `node scripts/prod-smoke.mjs`. Source : [check.yml](../../.github/workflows/check.yml).

## Cibles de build

Le dépôt produit deux artefacts SSR sans changer de code : la sélection se fait au build via `ASTRO_ADAPTER` ([astro.config.mjs](../../astro.config.mjs)). Le défaut est le serveur Node standalone utilisé par Docker/Render ; la cible Vercel est un second build vérifié en CI. Pour reconstruire l'environnement Render, suis le [guide de A à Z](RENDER-DE-A-Z.md) : ce chapitre ne répète pas la procédure.

| Cible | Commande de vérification | Ce que ça prouve |
| --- | --- | --- |
| Node standalone (défaut) | `pnpm build` puis `node scripts/prod-smoke.mjs` | Construit `dist/server/entry.mjs` et vérifie les contrôles publics sur l'artefact construit ([check.yml](../../.github/workflows/check.yml), [prod-smoke.mjs](../../scripts/prod-smoke.mjs)). |
| Vercel | `ASTRO_ADAPTER=vercel pnpm build` | Construit l'artefact Vercel sélectionné au moment du build ; la CI pose `ASTRO_ADAPTER: vercel` puis lance `pnpm build` ([check.yml](../../.github/workflows/check.yml)). |

Sur la cible Node standalone, le build et `node scripts/prod-smoke.mjs` vérifient le comportement d'exécution de l'artefact construit, la suite navigateur s'exécutant sur le serveur de développement ; sur la cible Vercel, seul le succès du build est vérifié, sans smoke d'exécution ni comportement d'hébergement, ceux-ci nécessitant un déploiement Vercel.

## Contrôles publics

Ces contrôles sont ceux de [prod-smoke.mjs](../../scripts/prod-smoke.mjs).

| Chemin | Ce que ça prouve |
| --- | --- |
| `/api/health` | Le serveur répond `200` et le corps indique `status=ok`. C'est aussi la condition de disponibilité attendue par Render. |
| `/fr/legal` | La page légale répond `200`, avec `lang="fr"`, et ne contient ni placeholder « À compléter », ni jeton `{{variable}}` non résolu, ni « [To be completed] ». |
| `/sitemap-index.xml` | Le sitemap répond `200`, est servi en XML, utilise l'origine de production et ne contient ni `localhost` ni `127.0.0.1`. |
| `/robots.txt` | Le fichier répond `200`, est servi en `text/plain`, pointe vers le sitemap de production et ne contient ni `localhost` ni `127.0.0.1`. |

La règle de succès d'un health check Render est décrite dans [Health checks](../onrender/health-checks.md#2-succès-échec-et-en-tête-host). La surveillance en production repose sur les logs Render, `/api/health` et des contrôles `curl -I` ; il n'y a ni APM ni suivi d'erreurs centralisé, d'après [learn.md](../operations/learn.md).

La validation réelle de Caddy n'est pas faite par `prod-smoke.mjs` : celui-ci ne vérifie que le texte du `Caddyfile`. Voir [Limites connues](known-limits.md#limites-connues).
