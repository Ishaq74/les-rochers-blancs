# Recherche et sources primaires

Ce répertoire conserve les recherches, extraits et vérifications de sources. Ces documents servent de preuve et d'historique ; ils ne sont pas les procédures à suivre en production.

## Registre des recherches

Les dates ci-dessous sont celles portées par chaque note. Elles ne signifient pas que tous les liens externes et toutes les conclusions ont été revalidés lors de cette réorganisation.

| Document | Recherche / dernière mise à jour | Sources principales | Statut | Documents opérationnels soutenus |
|---|---|---|---|---|
| [Render — health checks](platforms/render/health-checks.md) | 16 décembre 2026 | Documentation officielle Render : health checks, troubleshooting, custom domains et Free. | Recherche migrée ; sources et limites conservées ; revalidation externe complète à faire avant opération. | [Référence Health checks](../deployment/render/reference/health-checks.md), [Domaines](../deployment/render/reference/domains.md), [Quick Start Render](../deployment/render/first-install.md). |
| [Render — Postgres](platforms/render/postgres.md) | 16 décembre 2026 | Documentation officielle Render : création/connexion Postgres, TLS, pooling, backups, Free, régions et réseau privé. | Recherche migrée ; points non documentés explicitement conservés ; revalidation du plan nécessaire avant suppression/restauration. | [Référence Postgres](../deployment/render/reference/postgres.md), [Quick Start Render](../deployment/render/first-install.md), [Sauvegarde/restauration](../operations/backup-restore/README.md). |
| [Render — Web Service](platforms/render/web-service.md) | 16 décembre 2026, complétée le 19 décembre 2026 | Documentation officielle Render et Cloudflare pour le dépôt, Docker, déploiements, environnement et IP client. | Recherche migrée ; libellés non vérifiés maintenus dans « Non documenté ici » ; revalidation UI à faire avant action. | [Référence Web Service](../deployment/render/reference/web-service.md), [Quick Start Render](../deployment/render/first-install.md), [Migrations Render](../deployment/render/migrations.md). |
| [Vercel — sources primaires](platforms/vercel/primary-sources.md) | 18 décembre 2026, complétée le 19 décembre 2026 | Documentation officielle Vercel, documentation Astro et lecture des fichiers du dépôt. | Recherche migrée ; le non-support du stockage durable local est conservé comme limite ; revalider runtime et API avant déploiement. | [Quick Start Vercel](../deployment/vercel/first-install.md), [Runtime et stockage](../deployment/vercel/runtime-and-storage.md). |
| [VPS / IONOS](platforms/vps/ionos.md) | 18 décembre 2026 | Documentation officielle IONOS Cloud, Node.js, pnpm et systemd. | Recherche migrée ; le périmètre IONOS Cloud est explicitement distingué du VPS grand public ; vérifier l'offre souscrite. | [Périmètre IONOS](../deployment/vps/ionos.md), [Quick Start VPS](../deployment/vps/first-install.md), [Node/systemd](../deployment/vps/node-systemd.md). |
| [Facturation française](compliance/french-invoicing.md) | 14 décembre 2026, mise à jour du 17 décembre 2026 | Légifrance, Service-Public, BOFiP, impots.gouv.fr, CNIL et FNFE-MPE. | Recherche migrée ; ne constitue pas un avis juridique/fiscal ; revalidation normative et validation du propriétaire indispensables avant émission. | [Mentions légales et CMS](../operations/content/legal-notices.md), [Référence des données d'émetteur](../reference/runtime-configuration.md). |
| [Identité légale](legal/identity-sources.md) | 17 décembre 2026, complément au 19 décembre 2026 | Registre INSEE/RNE, annuaire des entreprises et sources publiques complémentaires citées dans la note. | Recherche migrée ; seules les valeurs explicitement sourcées sont rapportées ; confirmation du propriétaire toujours requise. | [Mentions légales et CMS](../operations/content/legal-notices.md), [Configuration de l'émetteur](../reference/runtime-configuration.md). |
| [Références de projets Astro](architecture/astro-reference-repositories.md) | 10 décembre 2026, sections complémentaires jusqu'au 21 décembre 2026 | Comparaison de trois dépôts Astro et état local du projet au fil des travaux de décembre. | Recherche migrée ; instantanés datés à lire comme historique architectural, pas comme garantie de compatibilité actuelle. | [Architecture cible](../architecture/target-structure.md), [Consignes AGENTS](../../AGENTS.md), [Standards de code](../../CODING_STANDARDS.md). |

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
