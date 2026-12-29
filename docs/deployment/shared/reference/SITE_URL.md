> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/SITE_URL.md` est conservée comme renvoi de compatibilité.

# SITE_URL

```text
SITE_URL=https://<ORIGINE_PUBLIQUE>
```

`SITE_URL` est l'origine publique unique. `getDeploymentConfig()` la lit en premier. Quand elle est absente, il retombe sur l'alias déprécié `BETTER_AUTH_URL`. Le fichier local `.env.render` et le service Render doivent définir la même valeur `SITE_URL`, par exemple `https://les-rochers-blancs.onrender.com`. Toutes les pages étant en SSR, l'origine est résolue au runtime et non au build. `astro.config.mjs` accepte un `site` absent au build.

Une valeur absente des deux variables lève une erreur. En production, une origine `http` hors loopback est rejetée.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).