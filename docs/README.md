# Documentation

La documentation est organisée par usage. Cette page est le point d'entrée ; elle ne remplace pas les guides détaillés.

## Choisir son parcours

- **[Démarrage du projet](getting-started/README.md)** — comprendre les prérequis et lancer l'application localement.
- **[Déploiement](deployment/README.md)** — choisir VPS, Render ou Vercel ; comparer les contraintes et suivre l'installation ou la mise à jour.
- **[Exploitation et maintenance](operations/README.md)** — intervenir après mise en ligne : base, migrations, sauvegardes, incidents et contenus.
- **[Références transversales](reference/README.md)** — retrouver les variables runtime/build et les commandes du dépôt sans multiplier les petites fiches.
- **[Architecture](architecture/README.md)** — organisation technique du code, structure cible et liens vers les ADR.
- **[Décisions d'architecture](adr/README.md)** — décisions enregistrées et leur statut.
- **[Recherche et sources](research/README.md)** — notes de recherche et extraits de documentation primaire ; ce ne sont pas des procédures à exécuter telles quelles.
- **[Audits](audits/README.md)** — constats datés, inventaires et historique des vérifications.
- **[Archives](archive/README.md)** — instantanés datés des anciennes versions de documents remaniés.

## Contributions et gouvernance

La documentation de travail interne se trouve dans [AGENTS.md](../AGENTS.md) et [docs/agents/](agents/README.md). Ces consignes sont destinées aux contributeurs et aux agents de développement ; elles ne font pas partie du parcours de déploiement ou d'exploitation.

## Règles de lecture

1. Un guide de déploiement décrit un parcours opératoire ; une note de recherche apporte des preuves et des sources, mais ne remplace pas ce guide.
2. Les exemples contenant des secrets ou des identifiants sont des modèles : ne jamais copier une valeur réelle dans Git.
3. Une vérification CI prouve uniquement ce que le job exécute. Elle ne prouve pas qu'un déploiement réel, un stockage distant ou une restauration ont été testés.
4. Avant toute opération destructive (suppression d'une base, reconstruction, restauration), lire les avertissements et vérifier une sauvegarde exploitable.
5. En cas de divergence, le code et les fichiers de configuration versionnés font foi pour le comportement de l'application ; la documentation officielle de l'hébergeur fait foi pour l'interface et les limites de sa plateforme. Signaler toute divergence au lieu de la masquer.

## Audit documentaire

L'[inventaire documentaire](audits/documentation-inventory.md) décrit le rôle et le devenir des 60 fichiers présents dans `docs/` sur le commit de référence audité. La [matrice de migration](audits/documentation-migration-status.md) consigne les écarts entre le plan directeur et leur mise en œuvre. Les documents historiques ne sont déplacés qu'après migration du contenu et vérification des liens entrants.
