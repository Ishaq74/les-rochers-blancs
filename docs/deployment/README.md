# Déployer l'application

Choisissez une cible, puis suivez le parcours correspondant. Cette section décrit l'installation et les mises à jour ; les tâches récurrentes après mise en service sont dans [Opérations et maintenance](../operations/index.md).

## Parcours par plateforme

- **[VPS](vps/README.md)** — Node standalone avec systemd/Caddy ou Docker Compose.
- **[Render](render/README.md)** — service Docker, PostgreSQL managé et stockage persistant.
- **[Vercel](vercel/README.md)** — build avec adaptateur Vercel ; stockage externe requis pour les fichiers durables.

## Règles communes

- [Configuration et secrets](shared/configuration.md)
- [PostgreSQL et migrations](shared/database-and-migrations.md)
- [Stockage persistant](shared/persistent-storage.md)
- [Checklist de production](shared/production-checklist.md)
- [Vérifications](verification.md)
- [Limites connues](known-limits.md)

## Distinguer les opérations

1. **Installation initiale** : créer les ressources, configurer les secrets, appliquer les migrations et vérifier l'application.
2. **Mise à jour** : déployer une nouvelle version en préservant les données et le stockage existants.
3. **Migration de schéma** : opération base de données, à préparer et sauvegarder séparément.
4. **Restauration** : procédure de reprise après incident, à tester avant d'en avoir besoin.
5. **Reconstruction** : suppression/recréation de ressources ; opération destructive qui exige sauvegarde vérifiée et plan de retour arrière.

⚠️ Le document historique [RENDER-DE-A-Z.md](RENDER-DE-A-Z.md) contient des étapes de suppression/recréation. Ne pas l'utiliser comme procédure normale de mise à jour. Voir [le parcours Render](render/README.md).

## Niveau de preuve

Une procédure écrite ne prouve pas qu'un déploiement réel a été effectué. La page [Vérifications](verification.md) doit distinguer explicitement les contrôles exécutés en CI, les tests locaux et les validations réalisées sur un hébergeur réel.

## Historique

Les pages historiques restent accessibles pendant la migration afin de préserver les liens entrants. Leur fusion ou déplacement ne sera terminé qu'après comparaison des contenus et vérification des liens.

## Déploiement — reconstruire l'environnement

Ancienne ancre conservée pour compatibilité. Les parcours actuels sont séparés entre [Première installation Render](render/first-install.md), [Mise à jour Render](render/updates.md) et [Reconstruction Render](render/rebuild-existing.md).