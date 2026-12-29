# Stockage persistant

L'application écrit des fichiers utilisateurs et des documents de facturation. Un disque local éphémère ne convient pas à ces données.

## Répertoires

- `UPLOADS_DIR` : fichiers téléversés.
- `INVOICE_DOCUMENTS_DIR` : documents de facturation, à conserver hors de l'arborescence publique des uploads.
- En Docker Compose, les données doivent résider sur des volumes nommés ou un stockage explicitement persistant.

Les chemins par défaut et les variables sont définis dans [`.env.example`](../../../.env.example) et les références associées.

## Selon la plateforme

| Cible | Exigence |
|---|---|
| VPS Node/systemd | Répertoires sur un volume durable du serveur, droits d'accès limités au compte de service et sauvegarde hors machine. |
| VPS Docker Compose | Volumes Docker persistants ; inclure uploads et factures dans le plan de sauvegarde. |
| Render | Disque persistant monté au chemin attendu par le runtime ; vérifier les contraintes d'instance et de déploiement du type de disque choisi. |
| Vercel | Ne pas compter sur le système de fichiers local pour conserver les fichiers entre invocations ; prévoir un stockage externe durable avant la production. |

## Sauvegarde et restauration

Une sauvegarde de la base seule ne suffit pas si les fichiers sont stockés séparément. Le plan de reprise doit couvrir PostgreSQL, les uploads, les documents de facturation et les secrets/configurations nécessaires à la restauration.

Une sauvegarde n'est considérée comme fiable qu'après un test de restauration. Documenter la date, le périmètre, la durée et le résultat du dernier test.