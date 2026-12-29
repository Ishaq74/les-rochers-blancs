> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/ASTRO_ADAPTER.md` est conservée comme renvoi de compatibilité.

# ASTRO_ADAPTER

```text
ASTRO_ADAPTER=vercel
```

`ASTRO_ADAPTER` sélectionne l'adaptateur au moment du build. Sans valeur, le projet utilise `@astrojs/node` en mode `standalone`. Avec `vercel`, il utilise `@astrojs/vercel`. La variable est lue par la configuration Astro et n'affecte pas le runtime.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).