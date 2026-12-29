> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/PGSSLMODE.md` est conservée comme renvoi de compatibilité.

# PGSSLMODE

```text
PGSSLMODE=require   # ou disable | verify-ca | verify-full
```

`PGSSLMODE` est le repli TLS quand `DATABASE_URL` n'a pas de `sslmode`. La valeur `disable` coupe le TLS ; `require`, `verify-ca` et `verify-full` l'activent. Un `sslmode` explicite dans l'URL gagne toujours. Sans valeur explicite, les hôtes loopback et l'hôte `db` restent sans TLS ; les hôtes distants passent en TLS seulement si `NODE_ENV=production`. Toute autre valeur est rejetée.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).