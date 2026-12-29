> Référence canonique de configuration. L'ancienne adresse `docs/operations/reference/UPLOADS_DIR.md` est conservée comme renvoi de compatibilité.

# UPLOADS_DIR

```text
UPLOADS_DIR=/srv/les-rochers-blancs/uploads
```

`UPLOADS_DIR` est le dossier où le runtime écrit les fichiers envoyés depuis l'administration. Le dossier doit être persistant sur un VPS et accessible en écriture au compte de service. Sur une plateforme sans serveur, le stockage local est éphémère.

Voir [Configuration commune](../configuration.md) et [références de déploiement](README.md).