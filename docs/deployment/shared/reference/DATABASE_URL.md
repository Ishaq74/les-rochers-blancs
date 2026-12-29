> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/DATABASE_URL.md` est conservée comme renvoi de compatibilité.

# DATABASE_URL

```text
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DBNAME>?sslmode=require
```

`DATABASE_URL` est la chaîne de connexion PostgreSQL complète. En production managée, elle porte `?sslmode=require`.

Son `sslmode` explicite prime sur `PGSSLMODE`. Sans `DATABASE_URL` au build, la résolution TLS est différée ; la couche base l'exige au runtime. Une valeur absente ou invalide empêche la connexion et la résolution TLS.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).