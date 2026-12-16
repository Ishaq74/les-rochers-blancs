# Renseigner les mentions légales

Ce guide met à jour les mentions légales depuis le back-office. Il aboutit à une valeur corrigée dans le CMS, sans modification des fichiers de seed.

## Ce que ça suppose

[Seed et compte admin](../learn.md#seed-et-compte-admin), [Contenu légal dans le CMS](../learn.md#contenu-legal-dans-le-cms) et [Santé et observation](../learn.md#sante-et-observation).

## Étapes

1. Connectez-vous à `/admin` avec le compte administrateur créé au bootstrap. [Seed et compte admin](../learn.md#seed-et-compte-admin).

2. Modifiez les mentions légales dans `/admin`, puis enregistrez. Les chambres et les menus se corrigent au même endroit. [Contenu légal dans le CMS](../learn.md#contenu-legal-dans-le-cms).

3. Ne modifiez pas `src/database/data/*.data.ts` et ne relancez pas [`pnpm db:seed`](../reference/pnpm-db-seed.md) pour appliquer la correction : un seed relancé réinsère les lignes supprimées dans `/admin`. [Seed et compte admin](../learn.md#seed-et-compte-admin).

4. Confirmez les valeurs légales avant la mise en ligne. Cette porte est décrite dans le [README](../../../README.md), sans la répéter ici.

5. Vérifiez la page publique après enregistrement. [Santé et observation](../learn.md#sante-et-observation).

## Résultat complet

```text
/admin  : modifier les mentions légales, puis enregistrer
vérification : page publique et curl -I https://<ORIGINE_PUBLIQUE>/<PAGE_LEGALE>
```

La valeur légale est corrigée dans le CMS. Les fichiers de seed et les tables de production restent inchangés.
