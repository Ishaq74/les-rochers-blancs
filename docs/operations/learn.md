# Concepts d'exploitation

Cette page explique les règles utiles après la mise en service. Les procédures d'installation et de mise à jour sont dans [Déploiement](../deployment/README.md).

## Données de référence et seed

Les données livrées avec le dépôt sont décrites par le manifeste `src/database/data/manifest.ts`.

[`pnpm db:seed`](reference/pnpm-db-seed.md) utilise `onConflictDoNothing()` sur les clés naturelles. Le relancer ne remplace pas les lignes existantes, mais il réinsère les lignes supprimées depuis le back-office. Ce n'est donc pas une commande générique de « remise à zéro » du contenu éditorial.

Les changements éditoriaux courants se font dans `/admin`, pas en modifiant les fichiers de seed ni en relançant la commande.

## Compte administrateur

[`pnpm seed:admin`](reference/pnpm-seed-admin.md) crée un compte administrateur si aucun compte de l'adresse indiquée n'existe. Le comportement est plus fort que « créer seulement » : si l'utilisateur existe déjà, le script met à jour son mot de passe. Ne relancez donc pas cette commande par automatisme en production.

Le secret est fourni via `ADMIN_PASSWORD` ou `ADMIN_PASSWORD_FILE`. Il ne doit pas être ajouté à Git ni passé en argument CLI, car un argument peut apparaître dans l'historique du shell.

## Modifier le contenu légal

Les mentions légales et les contenus administrables se corrigent dans `/admin`. Les fichiers `src/database/data/*.data.ts` sont des données de seed, pas l'interface d'édition de la production. Un nouveau seed peut réinsérer des données supprimées ; voir [Données de référence et seed](#donnees-de-reference-et-seed).

La vérification du contenu légal dans le parcours de production n'est pas une validation juridique. Les identifiants du vendeur et les mentions réglementaires doivent être confirmés par le propriétaire et, si nécessaire, son conseil.

Voir [Renseigner les mentions légales](guides/renseigner-les-mentions-legales.md).

## Santé de l'application

L'endpoint applicatif `GET /api/health` vérifie la disponibilité de PostgreSQL avec une requête simple. Il ne prouve pas que tous les parcours fonctionnels sont opérationnels : SMTP, uploads, facturation et tâches de maintenance nécessitent des tests distincts.

- [Vérifier la base Render](guides/verifier-la-base-render.md) est une procédure spécifique à Render.
- [Corriger en production](guides/corriger-en-production.md) décrit le diagnostic et la décision de retour arrière.
- [Vérification du déploiement](../deployment/verification.md) sépare les preuves CI des tests à effectuer sur l'hébergement réel.

La CI ne constitue pas un système d'observabilité de production. Vérifier les logs et configurer des alertes côté hébergeur avant de dépendre d'une surveillance uniquement manuelle.

## Limitation de débit et cache

Les compteurs de limitation de débit en production utilisent PostgreSQL lorsque `NODE_ENV=production`. Ne pas supposer que le stockage en mémoire de développement est représentatif du fonctionnement de production.

La politique de fraîcheur CMS décrite dans `src/core/freshness.ts` est locale au processus. Une invalidation faite par une instance n'invalide pas automatiquement le cache d'une autre instance. Avant d'augmenter le nombre de replicas, confirmer que cette limite est acceptable ou mettre en place une invalidation partagée.

## Références utiles

- [Configuration commune](../deployment/shared/configuration.md)
- [PostgreSQL et migrations](../deployment/shared/database-and-migrations.md)
- [Stockage persistant](../deployment/shared/persistent-storage.md)
- [Sauvegarder et restaurer](guides/sauvegarder-et-restaurer.md)