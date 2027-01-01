# Recherche et sources primaires

Ce répertoire conserve les recherches, extraits et vérifications de sources. Ces documents servent de preuve et d'historique ; ils ne sont pas les procédures à suivre en production.

## Registre des recherches

Les dates ci-dessous distinguent la recherche initiale des revalidations ciblées du 1er janvier 2027. Une revalidation ciblée ne signifie pas que chaque lien, champ d'interface ou conclusion de la note a été intégralement recontrôlé ; les limites et preuves ci-dessous restent explicites.

| Document | Recherche / dernière mise à jour | Sources principales | Statut | Documents opérationnels soutenus |
|---|---|---|---|---|
| [Render — health checks](platforms/render/health-checks.md) | 16 décembre 2026 ; contrôle ciblé 1er janvier 2027 | Documentation officielle Render : health checks et troubleshooting. | Lecture intégrale de la note ; revalidation ciblée des seuils HTTP, fenêtres d'échec et rate limiter. Détails Free/domaines et interface restent datés. | [Référence Health checks](../deployment/render/reference/health-checks.md), [Domaines](../deployment/render/reference/domains.md), [Quick Start Render](../deployment/render/first-install.md). |
| [Render — Postgres](platforms/render/postgres.md) | 16 décembre 2026 ; contrôle ciblé 1er janvier 2027 | Documentation officielle Render : Postgres, TLS, pooling, sauvegardes et récupération. | Lecture intégrale de la note ; fenêtres PITR, rétention des exports et limites Free reconsultées. Plan réel et restauration applicative restent à tester. | [Référence Postgres](../deployment/render/reference/postgres.md), [Quick Start Render](../deployment/render/first-install.md), [Sauvegarde/restauration](../operations/backup-restore/README.md). |
| [Render — Web Service](platforms/render/web-service.md) | 16 décembre 2026 ; complétée 19 décembre 2026 ; contrôle ciblé 1er janvier 2027 | Documentation officielle Render et Cloudflare pour dépôt, Docker, déploiements, environnement et IP client. | Lecture intégrale de la note ; port/host et comportement de déploiement revalidés. Les champs et écrans du dashboard restent à contrôler avant action. | [Référence Web Service](../deployment/render/reference/web-service.md), [Quick Start Render](../deployment/render/first-install.md), [Migrations Render](../deployment/render/migrations.md). |
| [Vercel — sources primaires](platforms/vercel/primary-sources.md) | 18 décembre 2026 ; complétée 19 décembre 2026 ; contrôle ciblé 1er janvier 2027 | Documentation officielle Vercel, documentation Astro et fichiers du dépôt. | Lecture intégrale ; filesystem Node `/tmp` et adaptateur Astro revalidés. La doc affiche 12.0.3 ; le dépôt verrouille 12.0.2. Runtime réel et stockage durable non testés. | [Quick Start Vercel](../deployment/vercel/first-install.md), [Runtime et stockage](../deployment/vercel/runtime-and-storage.md). |
| [VPS / IONOS](platforms/vps/ionos.md) | 18 décembre 2026 ; complément VPS/SMTP 1er janvier 2027 | Documentation IONOS Cloud/DCD, IONOS VPS/Cloud Panel, Node.js, pnpm et systemd. | Lecture intégrale ; port 25 sortant par défaut bloqué sur les offres VPS couvertes par Cloud Panel. Confirmer l'offre exacte et le fournisseur email. | [Périmètre IONOS](../deployment/vps/ionos.md), [Quick Start VPS](../deployment/vps/first-install.md), [Node/systemd](../deployment/vps/node-systemd.md). |
| [Facturation française](compliance/french-invoicing.md) | 14 décembre 2026 ; mise à jour 17 décembre 2026 ; contrôle ciblé 1er janvier 2027 | Légifrance, Service-Public, BOFiP, DGFiP/impots.gouv.fr, CNIL et FNFE-MPE. | Calendrier officiel et version Factur-X 1.10 recontrôlés dans les résultats/pages officielles. L'accès direct impots.gouv.fr était suspendu jusqu'au 4 janvier ; revalider avant décision légale. Pas un avis juridique/fiscal. | [Mentions légales et CMS](../operations/content/legal-notices.md), [Référence des données d'émetteur](../reference/runtime-configuration.md). |
| [Identité légale](legal/identity-sources.md) | 17 décembre 2026 ; complément 19 décembre 2026 ; contrôle ciblé 1er janvier 2027 | Registre INSEE/RNE et Annuaire des Entreprises ; sources privées/site de l'établissement citées dans la note. | SIREN, SIRET, TVA, statut, forme et adresse reconsultés sur le registre public (données mises à jour en 2026). Direction, hébergeur, médiateur et contacts du site restent à confirmer par le propriétaire. | [Mentions légales et CMS](../operations/content/legal-notices.md), [Configuration de l'émetteur](../reference/runtime-configuration.md). |
| [Références de projets Astro](architecture/astro-reference-repositories.md) | 10 décembre 2026, sections complémentaires jusqu'au 21 décembre 2026 | Comparaison de trois dépôts Astro et état local du projet au fil des travaux de décembre. | Recherche migrée ; instantanés datés à lire comme historique architectural, pas comme garantie de compatibilité actuelle. | [Architecture cible](../architecture/target-structure.md), [Consignes AGENTS](../../AGENTS.md), [Standards de code](../../CODING_STANDARDS.md). |

Les huit notes de recherche actives ont été relues intégralement dans le cadre de l'audit documentaire. Les contrôles externes datés du 1er janvier 2027 sont sélectifs : ils ne signifient pas que tous les parcours d'interface, plans, textes juridiques ou environnements hébergés ont été testés. Les instantanés Astro restent historiques ; les informations privées/site web de l'identité légale exigent une confirmation du propriétaire.

## Plateformes

- [Render](platforms/render/README.md) — health checks, Postgres et Web Service.
- [Vercel](platforms/vercel/README.md) — projet, adaptateur Astro, runtime et stockage.
- [VPS / IONOS](platforms/vps/README.md) — sources IONOS Cloud et limites de leur périmètre.

## Conformité, juridique et architecture

- [Conformité de facturation française](compliance/README.md).
- [Sources d'identité légale](legal/README.md).
- [Références de projets Astro](architecture/README.md).

## Règles de lecture

Les recherches sont des pièces de preuve datées. Une capture de documentation officielle n'est pas nécessairement actuelle : vérifier la page de l'éditeur avant une opération. Les conclusions applicables au dépôt doivent être reprises dans les guides de [déploiement](../deployment/README.md) ou d'[exploitation](../operations/README.md), en distinguant les faits plateforme des choix du projet.

Les recherches d'origine ont été déplacées sans suppression de leur contenu. Les anciens noms de fichiers sous `docs/research/` restent des renvois de compatibilité ; les documents actifs sont ceux du registre ci-dessus. La migration n'implique pas que chaque conclusion technique, juridique ou réglementaire a été revalidée au 1er janvier 2027.
