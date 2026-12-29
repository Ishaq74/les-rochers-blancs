> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/HOST.md` est conservée comme renvoi de compatibilité.

# HOST

```text
HOST=0.0.0.0
```

`HOST` est l'adresse d'écoute du serveur Node standalone. Une valeur `0.0.0.0` rend le service joignable depuis l'extérieur de son conteneur ou de sa machine. Le serveur compilé lit cette variable au démarrage.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).