> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/DB_WAIT_DELAY_MS.md` est conservée comme renvoi de compatibilité.

# DB_WAIT_DELAY_MS

```text
DB_WAIT_DELAY_MS=2000
```

`DB_WAIT_DELAY_MS` est le délai en millisecondes entre deux tentatives de [`pnpm db:wait`](../../../operations/reference/pnpm-db-wait.md). La valeur doit être un entier non négatif ; sinon `pnpm db:wait` échoue immédiatement.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).