# Compte administrateur

[`pnpm seed:admin`](../../reference/commands.md#pnpm-seed-admin) crée un compte administrateur si aucun compte de l'adresse indiquée n'existe. Si l'utilisateur existe déjà, le script met à jour son mot de passe sans changer son rôle. Ne relancez donc pas cette commande par automatisme en production.

Le secret est fourni via `ADMIN_PASSWORD` ou `ADMIN_PASSWORD_FILE`. Il ne doit pas être ajouté à Git ni passé en argument CLI, car un argument peut apparaître dans l'historique du shell.

Avant un bootstrap, vérifier l'adresse cible et confirmer qu'elle n'appartient pas déjà à un compte ordinaire. Le bootstrap Compose possède en plus un point de configuration non validé ; voir [Docker Compose sur VPS](../../deployment/vps/docker-compose.md#bootstrap-administrateur-point-non-valide).
