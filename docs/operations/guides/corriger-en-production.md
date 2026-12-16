# Corriger en production

Ce guide décrit le chemin d'une correction en production et les limites du retour arrière. Il aboutit à un correctif déployé et à une décision de rollback explicite.

## Ce que ça suppose

[Contenu légal dans le CMS](../learn.md#contenu-legal-dans-le-cms), [Migration Drizzle](../learn.md#migration-drizzle), [Santé et observation](../learn.md#sante-et-observation) et [Limitation de débit PostgreSQL](../learn.md#limitation-de-debit-postgresql).

## Étapes

1. Corrigez le contenu dans `/admin`. Ne modifiez pas les fichiers de seed pour appliquer une correction. [Contenu légal dans le CMS](../learn.md#contenu-legal-dans-le-cms).

2. Pour un changement de schéma, commettez une migration Drizzle. Ne modifiez jamais les tables de production à la main. [Migration Drizzle](../learn.md#migration-drizzle) et le guide [Appliquer une migration](appliquer-une-migration.md).

3. Suivez le flux de hotfix : branche et PR, puis CI avec `pnpm check`, le build, `prod-smoke` et `browser-deep`, puis déploiement Render. Appliquez la migration avant l'application. [Migration Drizzle](../learn.md#migration-drizzle).

4. Pour un retour arrière du code, utilisez l'historique de déploiement Render. Les migrations de base sont irréversibles : un retour arrière exige un correctif vers l'avant ou une restauration testée. Ne promettez pas un retour arrière de la base. Voir le guide [Sauvegarder et restaurer](sauvegarder-et-restaurer.md).

5. Observez le résultat avec les logs Render, `/api/health` et des contrôles `curl -I`. [Santé et observation](../learn.md#sante-et-observation).

## Résultat complet

```text
branche + PR
CI : pnpm check, build, prod-smoke, browser-deep
Render : déployer le code
base : pnpm db:wait && pnpm db:baseline && pnpm db:migrate
observation : logs Render, curl -I https://<ORIGINE_PUBLIQUE>/api/health
```

Le correctif est en ligne. Le code peut revenir en arrière via Render ; la base, non, sauf correctif vers l'avant ou restauration testée.
