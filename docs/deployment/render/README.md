# Déployer sur Render

Choisissez la procédure correspondant à l'opération voulue. Les références factuelles Render sont dans le sous-dossier [reference](reference/README.md) ; les recherches et sources primaires sont dans [Research — Render](../../research/README.md).

## Procédures canoniques

- [Première installation](first-install.md) — créer une nouvelle base et un Web Service sans supprimer de ressource existante.
- [Mettre à jour un déploiement](updates.md) — déployer une version en préservant les données.
- [Migrations Drizzle](migrations.md) — exécuter les migrations dans un contexte qui possède les outils requis.
- [Disque persistant](persistent-disk.md) — stockage des uploads et documents de facturation.
- [Reconstruction d'un environnement existant](rebuild-existing.md) — opération à risque, après sauvegardes testées.

## Références de plateforme

- [Postgres](reference/postgres.md)
- [Web Service](reference/web-service.md)
- [Health checks](reference/health-checks.md)
- [Domaines personnalisés](reference/domains.md)

## Qualification actuelle

La CI du dépôt ne construit pas encore l'image Docker complète et ne réalise pas de smoke test sur un service Render réel. La documentation ne doit donc pas présenter Render comme validé par un déploiement réel récent. Voir [Vérification](../verification.md) et [Limites connues](../known-limits.md).

Les anciennes pages [RENDER-DE-A-Z.md](../RENDER-DE-A-Z.md) et [from-zero.md](../from-zero.md) sont conservées pour compatibilité/historique ; ne les utilisez pas comme procédure de mise à jour.
