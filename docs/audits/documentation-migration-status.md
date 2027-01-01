# Matrice de mise en œuvre du plan directeur documentaire

Référence : `plan_architecture_documentaire_les_rochers_blancs_2026-12-29.pdf`, cadrage du 29 décembre 2026. Cette matrice distingue la structure documentaire mise en place, le contrôle automatisé et les validations pratiques qui ne peuvent pas être déclarées faites sans preuve d'exécution.

## Structure et navigation

| Livrable du plan | Réalisation sur la branche | État |
|---|---|---|
| Carte globale `docs/README.md` | Parcours par lecteur vers Getting started, Deployment, Operations, Reference, Architecture, ADR, Research, Agents, Audits et Archive. | Mis en place |
| Démarrage local séparé | `docs/getting-started/README.md` et `local-development.md`; le README racine renvoie vers cette source. | Mis en place |
| Index Deployment et matrice des cibles | `docs/deployment/README.md` compare Node VPS, Docker Compose, Render et Vercel avec stockage, DB/migrations, preuves et validations restantes. | Mis en place |
| Quick Starts et statut de preuve | Première installation Render, VPS et Vercel séparées ; cartes de statut en tête des procédures, avec build, runtime hébergé, dépendances externes, restauration et limites. | Mis en place ; Vercel reste seulement qualifié au niveau build |
| Operations après mise en ligne | `docs/operations/README.md` et sous-dossiers `concepts/`, `database/`, `incidents/`, `backup-restore/`, `content/`, `maintenance/`. Les anciens chemins restent des renvois. | Mis en place |
| Références transversales regroupées | `runtime-configuration.md` croise les 42 clés de `.env.example` avec les lectures du code, les phases, secrets/données publiques, défauts et cibles ; `commands.md` documente effets, préconditions, risques et disponibilité CI. L'entrée fantôme `ADMIN_NAME` a été retirée. | Mis en place ; contrôles QA propres aux tests hors catalogue de déploiement |
| Architecture et ADR | `docs/architecture/README.md` ajouté ; `target-structure.md` et les ADR conservent leur rôle. | Mis en place |
| Research par famille | Les huit recherches ont été regroupées sous `platforms/`, `compliance/`, `legal/`, `architecture/`; les huit notes ont été relues intégralement et le registre indique dates, sources, statut et documents soutenus. Les sources clés Render, Vercel, IONOS, DGFiP/FNFE et l'Annuaire des Entreprises ont fait l'objet de contrôles ciblés au 1er janvier 2027. | Relecture de contenu terminée ; revalidation externe ciblée consignée ; notes Astro historiques et validation du propriétaire toujours requises pour identité légale. |
| Références Render | `docs/onrender/` a été supprimé ; les quatre fiches canoniques sont sous `docs/deployment/render/reference/` et les recherches sous `docs/research/platforms/render/`. | Mis en place ; liens contrôlés par `check:docs` sur la tête de cette branche | 
| Agents | L'index Agents est conservé ; `AGENTS.md` et les trois skills qui pointaient vers l'ancienne recherche Astro ou l'ancien parcours Render ont été actualisés sans déplacer le corpus `.agents/skills/`. | Mis en place |
| Audit historique | Le rapport préproduction est archivé dans `docs/audits/2026-12-pre-production.md`; l'ancien chemin est conservé. | Mis en place |

## Contrôles automatisés

| Contrôle attendu | Réalisation | État |
|---|---|---|
| Liens Markdown locaux et ancres | `scripts/check-docs.ts` parcourt la documentation active, résout les chemins relatifs et root-relative `/docs/`, et vérifie les ancres de titres. | Dernier passage connu vert : workflow #53168893209, commit `92f5727e7654b3e63572b580453623124e85317f` ; nouveau passage requis après les corrections de ce commit. |
| Fences Markdown équilibrées | Le script vérifie les clôtures backticks/tilde sans imposer une liste de langages. | Dernier passage connu vert : 148 fichiers Markdown contrôlés par workflow #53168893209 ; nouveau passage requis après les corrections de ce commit |
| `pnpm check:docs` | Ajouté au package et au pipeline ; le contrôle est placé avant l'audit de dépendances pour exposer son résultat même si l'audit bloque les étapes suivantes. | Dernier passage connu vert : 148 fichiers Markdown, aucun lien local, ancre ou fence en erreur, workflow #53168893209 ; nouveau passage requis après les corrections de ce commit |
| Ancien `check-ops-docs.ts` | Retiré après le succès de `pnpm check:docs` ; `check:ops-docs`, `urls.txt` et `redirects.txt` sont également retirés car aucun mécanisme de redirection réel ne les consommait. | Retiré après les contrôles verts du nouveau vérificateur ; le CI du commit suivant doit confirmer les liens des notes révisées |
| Syntaxe Markdown complète | Le nouveau script vérifie liens/ancres/fences, sans installer de parseur ou de dépendance supplémentaire. | Hors du périmètre automatique actuel ; revue humaine |

## Sécurité des commandes de seed

La revue de `scripts/seed.ts`, `scripts/seed-manifest.ts` et `src/database/data/manifest.ts` a montré que `pnpm db:seed` et `pnpm seed:blog` lancent le même runner : dans une transaction, il supprime les lignes ciblées par les clés naturelles du manifeste, puis réinsère les valeurs versionnées. La description précédente d'un simple insert `onConflictDoNothing()` idempotent était incorrecte. `docs/reference/commands.md` et `docs/operations/concepts/reference-data-and-seed.md` avertissent désormais que des personnalisations CMS correspondant à ces clés peuvent être remplacées, et demandent revue du manifeste, sauvegarde et confirmation de la cible. Aucun code applicatif n'a été modifié.

## Blocages et validations opérationnelles — non déclarées faites

Le workflow #53168893209 sur le commit `92f5727e7654b3e63572b580453623124e85317f` a terminé avec **failure** à l'étape `pnpm audit --audit-level moderate`. Le contrôle documentaire a réussi juste avant : `check-docs: 148 Markdown files; local links, anchors and fenced blocks OK`. L'audit signale 13 vulnérabilités dans l'arbre de dépendances (2 high, 9 moderate, 2 low). Les étapes suivantes — migrations, `pnpm check`, build Node, QA, build Vercel et Caddy — ont été ignorées. Aucune dépendance ou lockfile n'a été changé et le seuil d'audit n'a pas été abaissé. Le nouveau commit de revue documentaire doit relancer ce workflow avant de considérer les contrôles documentaires comme à jour.

| Sujet | Preuve nécessaire avant de déclarer validé |
|---|---|
| Recherche et références spécialisées | Relecture critique des huit corpus et références métier/réglementaires, dates, autorités, conclusions et liens sources. |
| Docker Compose | `docker compose config`, build, démarrage sur hôte jetable, migrations, bootstrap admin, volumes, Caddy, emails et health checks. |
| Sauvegarde/restauration | Exercice isolé couvrant PostgreSQL **et** uploads/documents, avec résultats et date consignés. |
| VPS réel | Installation systemd/Caddy ou Compose, permissions, firewall, DNS/TLS, emails, supervision, sauvegarde et restauration. |
| Render réel | Image Docker, contexte de migration, disque persistant, déploiement et smoke test hébergé. |
| Vercel réel | Runtime SSR, auth, migrations, stockage objet intégré, uploads/factures et restauration. |

Aucun succès de build ne remplace ces tests. Tant que les validations ci-dessus n'ont pas été exécutées et consignées, les guides doivent conserver un statut « non testé » ou « à qualifier » pour les environnements concernés.
