# Déployer l'application

Cette page est l'entrée unique des parcours d'hébergement. Choisissez une cible selon ses contraintes et son niveau de preuve ; les tâches récurrentes après la mise en ligne relèvent d'[Opérations](../operations/README.md).

## Comparaison des cibles

| Cible | Artefact et exécution | Base et migrations | Stockage durable | Preuve disponible | Validation encore requise |
|---|---|---|---|---|---|
| **VPS Node** | Build Node standalone, processus Node sous systemd, Caddy en reverse proxy. | PostgreSQL local ou distant ; migrations exécutées depuis un environnement contenant les outils Drizzle. | Répertoires uploads et factures sur disque, permissions et sauvegardes gérées par l'exploitant. | Build Node et smoke test local de l'artefact en CI ; syntaxe Caddy validée. | Installation VPS réelle, systemd, DNS/TLS, firewall, permissions, emails, sauvegarde et restauration. |
| **VPS Docker Compose** | Dockerfile et stack Compose : PostgreSQL, migration one-shot, application, Caddy et sauvegarde optionnelle. | PostgreSQL 17 dans le service Compose ; migration via le service `migrate`. | Volumes nommés ; le service `backup` ne sauvegarde que PostgreSQL, pas uploads/factures. | Fichiers présents dans le dépôt ; syntaxe Caddy validée. | Build image, démarrage stack, bootstrap admin, migrations, volumes, health checks et restauration sur hôte de test. |
| **Render Docker** | Web Service construit depuis le Dockerfile ; cible runtime distincte de la cible migrate. | PostgreSQL managé ; migrations depuis un environnement qui contient `drizzle/`, `drizzle.config.ts` et Drizzle Kit. | Disque persistant monté sur `/app/storage` ; contraintes de plan et d'instances à vérifier. | Parcours et références adossés à des sources Render ; build Node CI. | Build Docker, migrations dans le contexte cible, disque, déploiement et smoke test Render réels. |
| **Vercel SSR** | Build Astro avec `ASTRO_ADAPTER=vercel` ; artefact séparé du build Node. | PostgreSQL externe ; méthode de migration à exécuter hors du runtime si nécessaire. | Stockage objet/externe durable requis pour uploads et documents de facturation ; filesystem des fonctions non durable. | Build Vercel exécuté en CI. | Smoke runtime, auth, migrations, intégration stockage durable, uploads, factures et restauration. |

Aucun build CI ne prouve à lui seul un déploiement réel. Les statuts détaillés et les critères de contrôle sont dans [Vérification](verification.md).

## Parcours par plateforme

- **[VPS](vps/README.md)** — Node standalone avec systemd/Caddy ou Docker Compose ; limites IONOS précisées séparément.
- **[Render](render/README.md)** — Web Service Docker, PostgreSQL managé et stockage persistant.
- **[Vercel](vercel/README.md)** — build avec adaptateur Vercel ; stockage externe requis pour les fichiers durables.

## Règles communes

- [Configuration et secrets](shared/configuration.md) et [référence centrale des variables](../reference/runtime-configuration.md).
- [PostgreSQL et migrations](shared/database-and-migrations.md) et [référence centrale des commandes](../reference/commands.md).
- [Stockage persistant](shared/persistent-storage.md).
- [Checklist de production](shared/production-checklist.md).
- [Limites connues](known-limits.md).

## Distinguer les opérations

1. **Installation initiale** : créer les ressources et configurer les secrets sans supprimer de ressource existante.
2. **Mise à jour** : déployer une nouvelle version en préservant les données et le stockage existants.
3. **Migration de schéma** : opération base de données, à préparer et sauvegarder séparément.
4. **Restauration** : procédure de reprise après incident, à tester avant d'en avoir besoin.
5. **Reconstruction** : suppression/recréation de ressources ; opération destructive exigeant sauvegarde testée, confirmation des ressources visées et plan de retour arrière.

## Niveau de preuve

Une procédure écrite ne prouve pas qu'un déploiement réel a été effectué. Chaque dossier de cible distingue les contrôles CI, les essais locaux, les essais réels sur l'hébergeur et les points non vérifiés.
