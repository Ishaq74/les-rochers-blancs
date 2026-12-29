> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `docs/operations/guides/deployer-sur-render.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

# Déployer sur Render

Ce guide déploie l'application sur Render avec une base PostgreSQL managée. Il aboutit à une application qui répond sur son origine publique.

## Ce que ça suppose

Aucune lecture préalable. Les concepts rencontrés sont reliés à leur home : [Origine publique](../learn.md#origine-publique), [Base managée Render](../learn.md#base-managee-render), [TLS de la base](../learn.md#tls-de-la-base) et [Migration Drizzle](../learn.md#migration-drizzle).

## Étapes

1. Configurez le déploiement dans le tableau de bord Render. Le dépôt ne contient pas de `render.yaml`. L'image est construite depuis `Dockerfile`. [Base managée Render](../learn.md#base-managee-render).

2. Définissez [`DATABASE_URL`](../reference/DATABASE_URL.md) avec `?sslmode=require` dans les variables Render. Ne commitez jamais ces valeurs. [TLS de la base](../learn.md#tls-de-la-base).

3. Définissez [`SITE_URL`](../reference/SITE_URL.md) dans Render et dans le fichier local `.env.render`. `BETTER_AUTH_URL` reste seulement un alias déprécié. La résolution de cette origine est décrite dans [Origine publique](../learn.md#origine-publique).

4. Lancez la chaîne de migration avant l'application : [`pnpm db:wait`](../reference/pnpm-db-wait.md), puis [`pnpm db:baseline`](../reference/pnpm-db-baseline.md), puis [`pnpm db:migrate`](../reference/pnpm-db-migrate.md). [Migration Drizzle](../learn.md#migration-drizzle).

5. Vérifiez la base avec [`pnpm db:check`](../reference/pnpm-db-check.md) et l'application avec `/api/health`. [Santé et observation](../learn.md#sante-et-observation).

## Résultat complet

```text
# Tableau de bord Render :
#   Build : Dockerfile
#   Variables : DATABASE_URL (?sslmode=require), SITE_URL, BETTER_AUTH_SECRET
#   Ajouter aussi INVOICE_ISSUER_*, le SMTP réel et un disque persistant /app/storage
#   Aucun render.yaml ; .env.render n'entre jamais dans l'image

pnpm db:wait && pnpm db:baseline && pnpm db:migrate
pnpm db:check
curl -I https://<ORIGINE_PUBLIQUE>/api/health
```

L'application répond sur son origine publique. La procédure canonique complète — identité vendeur, SMTP, persistance et vérifications — est dans [RENDER-DE-A-Z.md](../../deployment/RENDER-DE-A-Z.md).
