# Données de référence et seed

Les données livrées avec le dépôt sont décrites par le manifeste `src/database/data/manifest.ts` et les fichiers `src/database/data/*.data.ts`.

[`pnpm db:seed`](../../reference/commands.md#pnpm-db-seed) et [`pnpm seed:blog`](../../reference/commands.md#catalogue-des-autres-scripts-de-package) lancent le même runner de manifeste. **Le seed n'est pas non destructif** : dans une transaction, il supprime en ordre FK inverse les lignes qui correspondent aux clés naturelles des jeux de données, puis les recrée à partir des valeurs versionnées. L'appel ultérieur à `onConflictDoNothing()` ne change pas cette séquence.

Cela signifie que les personnalisations faites dans le CMS sur une entrée ciblée par le manifeste — notamment les réglages de site, contenus CMS et pages légales — peuvent être remplacées par les valeurs du dépôt. Les lignes qui ne correspondent pas aux clés naturelles ciblées ne sont pas supprimées par ce mécanisme. Le seed n'efface pas toute la base, mais il réinitialise effectivement les enregistrements versionnés qu'il cible.

Avant toute exécution, surtout en production :

1. Lire le manifeste et chaque jeu de données qu'il référence ; vérifier les clés naturelles et les tables touchées.
2. Confirmer explicitement l'environnement et la valeur de `DATABASE_URL`.
3. Sauvegarder la base et vérifier qu'une restauration est disponible.
4. Informer le propriétaire des personnalisations CMS susceptibles d'être remplacées.
5. Exécuter uniquement dans le cadre d'une opération planifiée, puis contrôler les données.

Les changements éditoriaux courants se font dans `/admin`. Ne relancez pas le seed pour « réparer » une page ou synchroniser le contenu sans avoir évalué les lignes ciblées et l'impact sur les modifications du propriétaire.

Voir aussi [Compte administrateur](account-administration.md), [Renseigner les mentions légales](../content/legal-notices.md) et [Commandes et scripts](../../reference/commands.md).
