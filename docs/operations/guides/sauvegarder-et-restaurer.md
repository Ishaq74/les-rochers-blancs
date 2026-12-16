# Sauvegarder et restaurer

Ce guide décrit les sauvegardes disponibles et ce qu'une restauration exige. Il aboutit à une décision de sauvegarde vérifiée, sans promesse de restauration non testée.

## Ce que ça suppose

[Base managée Render](../learn.md#base-managee-render), [Migration Drizzle](../learn.md#migration-drizzle) et [Santé et observation](../learn.md#sante-et-observation).

## Étapes

1. En local, le service `backup` est optionnel : il porte le profil `backup`, cible le conteneur `db` et garde les fichiers 30 jours. Activez ce profil pour produire une sauvegarde locale.

2. Sur Render, les sauvegardes et la restauration à un instant donné dépendent du plan. Vérifiez le comportement réel dans le tableau de bord Render. Ne supposez aucune garantie non confirmée. [Base managée Render](../learn.md#base-managee-render).

3. Une restauration n'a jamais été testée dans cet environnement. Testez une restauration avant de compter dessus. Ne prétendez pas qu'elle fonctionne.

4. Après une restauration éventuelle, rejouez les migrations vers l'avant avec [`pnpm db:migrate`](../reference/pnpm-db-migrate.md). Le guide [Corriger en production](corriger-en-production.md) décrit les limites du retour arrière.

5. Vérifiez la base restaurée avec [`pnpm db:check`](../reference/pnpm-db-check.md). [Santé et observation](../learn.md#sante-et-observation).

## Résultat complet

```text
# Local : docker compose --profile backup run --rm backup (rétention 30 jours)
# Render : vérifier les sauvegardes/PITR dans le tableau de bord
# Restauration : à tester avant de l'utiliser
pnpm db:migrate
pnpm db:check
```

La stratégie de sauvegarde est connue et documentée. La restauration reste à tester ; aucune garantie n'est avancée.
