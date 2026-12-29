# pnpm seed:admin

```text
pnpm seed:admin
# ADMIN_PASSWORD requis (ou ADMIN_PASSWORD_FILE)
```

`pnpm seed:admin` exécute `scripts/create-admin.ts`. Si l'adresse `ADMIN_EMAIL` n'existe pas, le script crée un compte avec le rôle `admin`. Si un utilisateur avec cette adresse existe déjà, le script met à jour le mot de passe du compte associé, mais ne change pas son rôle. Le script peut donc réinitialiser le mot de passe d'un utilisateur existant sans le promouvoir administrateur.

Le mot de passe doit contenir 12 à 128 caractères. Préférez `ADMIN_PASSWORD_FILE` ou l'environnement au passage d'un argument CLI. Vérifiez l'adresse cible avant d'exécuter la commande en production. Le service Compose `seed-admin` a un garde supplémentaire : il ne lance le script que si `ADMIN_PASSWORD` est défini et qu'aucun compte ayant le rôle `admin` n'existe.

La commande du package charge `.env`. Pour une autre source de variables, exécutez directement `pnpm exec tsx scripts/create-admin.ts` dans un processus dont l'environnement est déjà configuré.

Voir [Seed et compte admin](../learn.md#compte-administrateur).