# Matrice de mise en œuvre du plan directeur documentaire

Référence : `plan_architecture_documentaire_les_rochers_blancs_2026-12-29.pdf`, cadrage du 29 décembre 2026. Cette matrice distingue la structure documentaire mise en place, le contrôle automatisé et les validations pratiques qui ne peuvent pas être déclarées faites sans preuve d'exécution.

## Structure et navigation

| Livrable du plan | Réalisation sur la branche | État |
|---|---|---|
| Carte globale `docs/README.md` | Parcours par lecteur vers Getting started, Deployment, Operations, Reference, Architecture, ADR, Research, Agents, Audits et Archive. | Mis en place |
| Démarrage local séparé | `docs/getting-started/README.md` et `local-development.md`; le README racine renvoie vers cette source. | Mis en place |
| Index Deployment et matrice des cibles | `docs/deployment/README.md` compare Node VPS, Docker Compose, Render et Vercel avec stockage, DB/migrations, preuves et validations restantes. | Mis en place |
| Operations après mise en ligne | `docs/operations/README.md` et sous-dossiers `concepts/`, `database/`, `incidents/`, `backup-restore/`, `content/`. Les anciens chemins restent des renvois. | Mis en place |
| Références transversales regroupées | `docs/reference/runtime-configuration.md` et `commands.md` regroupent les anciennes fiches en deux références avec ancres. Les anciennes URLs deviennent des renvois. | Mis en place ; revue d'exhaustivité du code à terminer |
| Architecture et ADR | `docs/architecture/README.md` ajouté ; `target-structure.md` et les ADR conservent leur rôle. | Mis en place |
| Research par famille | Les huit recherches ont été regroupées sous `platforms/`, `compliance/`, `legal/`, `architecture/`; les anciens chemins pointent vers les nouveaux. | Déplacé sans réécriture du contenu ; relecture critique intégrale à terminer |
| Agents | L'index Agents est conservé ; `AGENTS.md` et les trois skills qui pointaient vers l'ancienne recherche Astro ou l'ancien parcours Render ont été actualisés sans déplacer le corpus `.agents/skills/`. | Mis en place |
| Audit historique | Le rapport préproduction est archivé dans `docs/audits/2026-12-pre-production.md`; l'ancien chemin est conservé. | Mis en place |

## Contrôles automatisés

| Contrôle attendu | Réalisation | État |
|---|---|---|
| Liens Markdown locaux et ancres | `scripts/check-docs.ts` parcourt la documentation active, résout les chemins relatifs et root-relative `/docs/`, et vérifie les ancres de titres. | Implémenté ; exécution CI en attente |
| Fences Markdown équilibrées | Le script vérifie les clôtures backticks/tilde sans imposer une liste de langages. | Implémenté ; exécution CI en attente |
| `pnpm check:docs` | Ajouté au package et au pipeline ; le contrôle est placé avant l'audit de dépendances pour exposer son résultat même si l'audit bloque les étapes suivantes. | Implémenté ; exécution CI en attente |
| Ancien `check-ops-docs.ts` | Retiré après le succès de `pnpm check:docs` sur le commit `d7fb7fc9c55901802f1a6bfe4b0157baa65c5d79` (workflow #53162087544). `check:ops-docs`, `urls.txt` et `redirects.txt` sont également retirés ; aucun mécanisme de redirection réel ne les consommait. | Retiré après équivalence du contrôle liens/ancres/fences |
| Syntaxe Markdown complète | Le nouveau script vérifie liens/ancres/fences, sans installer de parseur ou de dépendance supplémentaire. | Hors du périmètre automatique actuel ; revue humaine |

## Validations opérationnelles — non déclarées faites

| Sujet | Preuve nécessaire avant de déclarer validé |
|---|---|
| Recherche et références spécialisées | Relecture critique des huit corpus et références métier/réglementaires, dates, autorités, conclusions et liens sources. |
| Docker Compose | `docker compose config`, build, démarrage sur hôte jetable, migrations, bootstrap admin, volumes, Caddy, emails et health checks. |
| Sauvegarde/restauration | Exercice isolé couvrant PostgreSQL **et** uploads/documents, avec résultats et date consignés. |
| VPS réel | Installation systemd/Caddy ou Compose, permissions, firewall, DNS/TLS, emails, supervision, sauvegarde et restauration. |
| Render réel | Image Docker, contexte de migration, disque persistant, déploiement et smoke test hébergé. |
| Vercel réel | Runtime SSR, auth, migrations, stockage objet intégré, uploads/factures et restauration. |

Aucun succès de build ne remplace ces tests. Tant que les validations ci-dessus n'ont pas été exécutées et consignées, les guides doivent conserver un statut « non testé » ou « à qualifier » pour les environnements concernés.
