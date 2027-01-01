> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/DB_WAIT_MAX_ATTEMPTS.md` est conservée comme renvoi de compatibilité.

# DB_WAIT_MAX_ATTEMPTS

```text
DB_WAIT_MAX_ATTEMPTS=30
```

`DB_WAIT_MAX_ATTEMPTS` est le nombre maximal de tentatives de [`pnpm db:wait`](../../../operations/reference/pnpm-db-wait.md) avant échec. La valeur doit être un entier positif ; sinon `pnpm db:wait` échoue immédiatement.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).