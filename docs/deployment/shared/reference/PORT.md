> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/PORT.md` est conservée comme renvoi de compatibilité.

# PORT

```text
PORT=4321
```

`PORT` est le port d'écoute du serveur Node standalone. Le serveur compilé lit cette variable au démarrage ; sans valeur, il utilise le port par défaut de l'adaptateur. Sur un VPS, la valeur doit correspondre au port visé par le reverse proxy.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).