# Santé, limitation de débit et cache

L'endpoint applicatif `GET /api/health` vérifie la disponibilité de PostgreSQL avec une requête simple. Il ne prouve pas que tous les parcours fonctionnels sont opérationnels : SMTP, uploads, facturation et tâches de maintenance nécessitent des tests distincts.

La CI ne constitue pas un système d'observabilité de production. Vérifier les logs et configurer des alertes côté hébergeur avant de dépendre d'une surveillance uniquement manuelle. Voir [Vérification du déploiement](../../deployment/verification.md).

Les compteurs de limitation de débit en production utilisent PostgreSQL lorsque `NODE_ENV=production`. Ne pas supposer que le stockage en mémoire de développement est représentatif du fonctionnement de production.

La politique de fraîcheur CMS décrite dans `src/core/freshness.ts` est locale au processus. Une invalidation faite par une instance n'invalide pas automatiquement le cache d'une autre instance. Avant d'augmenter le nombre de replicas, confirmer que cette limite est acceptable ou mettre en place une invalidation partagée.

Pour un incident, suivre [Corriger en production](../incidents/production-incident.md). Pour Render, voir [Health checks](../../deployment/render/reference/health-checks.md).
