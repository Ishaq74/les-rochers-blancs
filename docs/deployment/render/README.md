# Déployer sur Render

Cette page rassemble le parcours Render. Les documents existants restent en place pendant la migration ; ne pas suivre plusieurs procédures concurrentes.

- [Guide Render complet existant](../RENDER-DE-A-Z.md)
- [Procédure courte historique](../../operations/guides/deployer-sur-render.md)
- [Reconstruire depuis zéro — procédure historique](../from-zero.md)
- [PostgreSQL Render](../../onrender/postgres.md)
- [Web Service Render](../../onrender/web-service.md)
- [Health checks Render](../../onrender/health-checks.md)
- [Domaines Render](../../onrender/domains.md)
- [Limites connues](../known-limits.md)
- [Vérification](../verification.md)

## Attention : trois opérations différentes

1. **Installation initiale** : créer les ressources et déployer sans supprimer de données existantes.
2. **Mise à jour** : déployer une nouvelle version en préservant la base et le disque.
3. **Reconstruction** : supprimer/recréer des ressources. Cette opération est destructive et ne doit jamais être confondue avec un déploiement normal.

Le guide `RENDER-DE-A-Z.md` contient actuellement des étapes de suppression/recréation. Tant qu'il n'a pas été scindé et revu, ne pas l'utiliser comme procédure de mise à jour d'une production existante.

## Niveau de validation

La configuration et les procédures sont documentées, mais la CI ne construit pas actuellement l'image Docker complète. Une procédure décrite n'est donc pas une preuve de déploiement Render réel. Vérifier le build Docker, le chemin des migrations, le disque persistant et le smoke test sur un environnement Render contrôlé avant de déclarer cette cible validée.