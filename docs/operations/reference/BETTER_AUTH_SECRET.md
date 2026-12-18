# BETTER_AUTH_SECRET

```text
BETTER_AUTH_SECRET=<SECRET_AU_MOINS_32_CARACTERES>
```

`BETTER_AUTH_SECRET` est la clé des sessions d'`Account`. Elle doit contenir au moins 32 caractères aléatoires et ne jamais être commitée. L'application la lit au runtime depuis l'environnement de l'hôte.

Voir [Configuration du runtime](../learn.md#configuration-du-runtime).
