# Données de référence et seed

Les données livrées avec le dépôt sont décrites par le manifeste `src/database/data/manifest.ts`.

[`pnpm db:seed`](../../reference/commands.md#pnpm-db-seed) utilise `onConflictDoNothing()` sur les clés naturelles. Le relancer ne remplace pas les lignes existantes, mais il réinsère les lignes supprimées depuis le back-office. Ce n'est donc pas une commande générique de « remise à zéro » du contenu éditorial.

Les changements éditoriaux courants se font dans `/admin`, pas en modifiant les fichiers de seed ni en relançant la commande. Avant tout seed en production, vérifier son manifeste et ses effets.

Voir aussi [Renseigner les mentions légales](../content/legal-notices.md) et [Commandes et scripts](../../reference/commands.md).
