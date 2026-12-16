# pnpm seed:admin

```text
pnpm seed:admin
# ADMIN_PASSWORD requis (ou ADMIN_PASSWORD_FILE)
```

`pnpm seed:admin` exécute `scripts/create-admin.ts`. Il crée le premier compte administrateur quand `ADMIN_PASSWORD` est défini et qu'aucun admin n'existe. Le service `seed-admin` de Compose applique la même condition et passe si un admin existe déjà. Un mot de passe absent ou trop court fait échouer la commande.

Voir [Seed et compte admin](../learn.md#seed-et-compte-admin).
