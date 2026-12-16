# Vérifier la base Render

Ce guide confirme que la base managée est joignable, que la bonne base et le bon utilisateur sont utilisés, et que le TLS est actif.

## Ce que ça suppose

[Base managée Render](../learn.md#base-managee-render), [TLS de la base](../learn.md#tls-de-la-base) et [Santé et observation](../learn.md#sante-et-observation).

## Étapes

1. Confirmez dans le tableau de bord Render que [`DATABASE_URL`](../reference/DATABASE_URL.md) porte `?sslmode=require`. Ne lisez jamais cette valeur depuis un fichier commité. [TLS de la base](../learn.md#tls-de-la-base).

2. Lancez [`pnpm db:check`](../reference/pnpm-db-check.md). La commande vérifie la connexion, affiche la base et l'utilisateur courants, puis compte les tables du schéma `public`. [Santé et observation](../learn.md#sante-et-observation).

3. Confirmez que l'origine publique vient de `BETTER_AUTH_URL`, puisque `.env.render` n'a pas de `SITE_URL`. [Origine publique](../learn.md#origine-publique) et [`SITE_URL`](../reference/SITE_URL.md).

4. Vérifiez l'application avec `curl -I` sur `/api/health`. La réponse est `{"status":"ok"}`. [Santé et observation](../learn.md#sante-et-observation).

## Résultat complet

```text
# Variables Render : DATABASE_URL=...?sslmode=require, BETTER_AUTH_URL=<ORIGINE_PUBLIQUE>
pnpm db:check
curl -I https://<ORIGINE_PUBLIQUE>/api/health
```

La base répond, l'utilisateur et le nombre de tables sont ceux attendus, et l'application expose son healthcheck.
