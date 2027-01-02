# Sauvegarder et restaurer

La sauvegarde doit couvrir les données relationnelles **et** les fichiers persistants. Une sauvegarde PostgreSQL seule ne permet pas de restaurer les uploads ou les documents de facturation.

## Périmètre à sauvegarder

- Base PostgreSQL : schéma, données et journal des migrations.
- Fichiers utilisateurs : répertoire configuré par `UPLOADS_DIR`.
- Documents de facturation : répertoire configuré par `INVOICE_DOCUMENTS_DIR`.
- Configuration nécessaire à la reprise : noms de variables, chemins, version applicative et procédure de récupération des secrets. Ne sauvegardez pas les secrets dans un fichier non protégé.

## Sauvegarde locale avec Docker Compose

Le service `backup` du fichier `docker-compose.yml` est optionnel et sauvegarde uniquement le service PostgreSQL `db` avec `pg_dump`, puis compresse la sortie dans `./backups`. Il supprime les fichiers de sauvegarde de plus de 30 jours. Il **ne sauvegarde pas** les volumes `uploads_data` et `invoices_data`, ni les volumes Caddy.

```bash
docker compose --profile backup run --rm backup
```

Prévoyez séparément une copie protégée des fichiers persistants et de la sauvegarde SQL hors de l'hôte. Une sauvegarde conservée uniquement sur le même VPS ne protège pas contre la perte de ce VPS.

### Inclure les deux volumes fichiers du service Compose

Le service applicatif s'appelle app et monte les volumes nommés sur /app/storage/uploads et /app/storage/invoices. Le service backup ne les inclut pas. Arrêtez l'application avant la copie afin de figer les écritures, mais laissez PostgreSQL en service :

```bash
set -euo pipefail
umask 077
BACKUP_DIR="/mnt/backups/les-rochers-blancs/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"
BACKUP_DIR="$(realpath "$BACKUP_DIR")"

APP_ID="$(docker inspect astro-app --format '{{.Id}}')"
UPLOADS_VOLUME="$(docker inspect "$APP_ID" --format '{{range .Mounts}}{{if eq .Destination "/app/storage/uploads"}}{{.Name}}{{end}}{{end}}')"
INVOICES_VOLUME="$(docker inspect "$APP_ID" --format '{{range .Mounts}}{{if eq .Destination "/app/storage/invoices"}}{{.Name}}{{end}}{{end}}')"
test -n "$UPLOADS_VOLUME" && test -n "$INVOICES_VOLUME"

restart_app() { docker compose start app >/dev/null 2>&1 || true; }
trap restart_app EXIT
docker compose stop app

docker compose --profile backup run --rm backup
DATABASE_BACKUP="$(ls -1t ./backups/backup_*.sql.gz | head -n 1)"
cp "$DATABASE_BACKUP" "$BACKUP_DIR/database.sql.gz"

docker run --rm -v "$UPLOADS_VOLUME:/source:ro" -v "$BACKUP_DIR:/backup" alpine:3.21 \
  sh -ec 'tar -czf /backup/uploads.tar.gz -C /source .'
docker run --rm -v "$INVOICES_VOLUME:/source:ro" -v "$BACKUP_DIR:/backup" alpine:3.21 \
  sh -ec 'tar -czf /backup/invoices.tar.gz -C /source .'

(
  cd "$BACKUP_DIR"
  sha256sum database.sql.gz uploads.tar.gz invoices.tar.gz > SHA256SUMS
  sha256sum --check SHA256SUMS
)
docker compose start app
trap - EXIT
```

Le dossier BACKUP_DIR doit être sur un volume ou un stockage distinct de l'hôte de production et doit ensuite être copié vers une destination indépendante. Si l'une des commandes échoue, le trap redémarre le service applicatif ; considérez la sauvegarde comme incomplète et ne supprimez pas les archives antérieures.

## Sauvegarde VPS Node/systemd

Conditions préalables : disposer des variables exportées DATABASE_URL, UPLOADS_DIR et INVOICE_DOCUMENTS_DIR via le gestionnaire de secrets ; vérifier que la destination est indépendante du disque applicatif ; coordonner l'arrêt de tous les processus qui écrivent dans les fichiers. L'exemple arrête l'application Node pour éviter un décalage entre le dump et les archives fichiers :

```bash
set -euo pipefail
test -n "$DATABASE_URL" && test -n "$UPLOADS_DIR" && test -n "$INVOICE_DOCUMENTS_DIR"
umask 077

BACKUP_DIR="/mnt/backups/les-rochers-blancs/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"
UPLOADS_DIR="$(realpath -e "$UPLOADS_DIR")"
INVOICE_DOCUMENTS_DIR="$(realpath -e "$INVOICE_DOCUMENTS_DIR")"
test -d "$UPLOADS_DIR" && test -d "$INVOICE_DOCUMENTS_DIR"

restart_app() { sudo systemctl start les-rochers-blancs >/dev/null 2>&1 || true; }
trap restart_app EXIT
sudo systemctl stop les-rochers-blancs

pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" \
  > "$BACKUP_DIR/database.dump"
tar --create --gzip --file="$BACKUP_DIR/uploads.tar.gz" --directory="$UPLOADS_DIR" .
tar --create --gzip --file="$BACKUP_DIR/invoices.tar.gz" --directory="$INVOICE_DOCUMENTS_DIR" .
(
  cd "$BACKUP_DIR"
  sha256sum database.dump uploads.tar.gz invoices.tar.gz > SHA256SUMS
  sha256sum --check SHA256SUMS
)
sudo systemctl start les-rochers-blancs
trap - EXIT
```

Copiez BACKUP_DIR vers la destination indépendante, vérifiez à nouveau les sommes après transfert et consignez la rétention. Si l'arrêt, le dump ou l'archivage échoue, ne poursuivez pas une reconstruction ou une mise à jour destructive.

## Render Postgres

Les fonctions PITR et exports logiques dépendent du plan de la base. Les bases Free n'ont pas de sauvegardes gérées et expirent après 30 jours selon la documentation Render vérifiée le 29 décembre 2026. Les exports logiques sont conservés sept jours ; téléchargez-les pour une conservation plus longue. Voir [Postgres Render](../../deployment/render/reference/postgres.md).

Les disques persistants Render reçoivent automatiquement un snapshot toutes les 24 heures ; ils sont conservés sept jours dans la même région. Une restauration de snapshot remplace l'état entier du disque, et toutes les écritures postérieures à ce snapshot sont perdues. Ce mécanisme est utile pour une récupération courte, mais ne remplace pas une copie indépendante à long terme. Le disque persistant doit donc être sauvegardé séparément de Postgres si les fichiers utilisateurs ou factures y sont stockés. Ne présumez pas que le backup de la base inclut le disque. Source : [Render Persistent Disks](https://render.com/docs/disks#disk-snapshots), vérifié le 29 décembre 2026.

## Restauration

### Préconditions et critères d'arrêt

- Restaurer d'abord dans un environnement isolé, avec une base neuve et des répertoires de fichiers distincts. Ne jamais utiliser un dump de test pour restaurer la base de production.
- Vérifier l'identité de la sauvegarde, sa date, sa provenance, son intégrité (SHA256SUMS) et la version PostgreSQL visée.
- Garder l'environnement d'origine intact jusqu'à la validation complète de la restauration et l'autorisation explicite du propriétaire.
- Arrêter immédiatement si une somme de contrôle ne correspond pas, si pg_restore/psql retourne une erreur, si un répertoire attendu manque, si les permissions sont incorrectes ou si db-check échoue. Ne pas basculer le trafic.

### Restaurer une sauvegarde VPS en staging

Les variables RESTORE_DATABASE_URL, RESTORE_UPLOADS_DIR et RESTORE_INVOICES_DIR doivent viser une base vide et deux répertoires neufs. BACKUP_DIR doit pointer vers la copie vérifiée de la sauvegarde :

```bash
set -euo pipefail
test -n "$RESTORE_DATABASE_URL" && test -n "$RESTORE_UPLOADS_DIR" \
  && test -n "$RESTORE_INVOICES_DIR" && test -n "$BACKUP_DIR"

(
  cd "$BACKUP_DIR"
  sha256sum --check SHA256SUMS
)
mkdir -p "$RESTORE_UPLOADS_DIR" "$RESTORE_INVOICES_DIR"
test -z "$(find "$RESTORE_UPLOADS_DIR" -mindepth 1 -print -quit)"
test -z "$(find "$RESTORE_INVOICES_DIR" -mindepth 1 -print -quit)"

pg_restore --exit-on-error --no-owner --no-privileges \
  --dbname="$RESTORE_DATABASE_URL" "$BACKUP_DIR/database.dump"
tar --extract --gzip --file="$BACKUP_DIR/uploads.tar.gz" \
  --directory="$RESTORE_UPLOADS_DIR"
tar --extract --gzip --file="$BACKUP_DIR/invoices.tar.gz" \
  --directory="$RESTORE_INVOICES_DIR"

DATABASE_URL="$RESTORE_DATABASE_URL" pnpm exec tsx scripts/db-check.ts
```

La base cible doit être créée au préalable par l'administrateur avec les droits adaptés. La commande pg_restore ci-dessus n'utilise pas --clean : elle restaure dans une base vide et n'efface donc pas les objets d'une autre base. Pour l'export SQL compressé produit par le service Compose, utilisez gzip -dc "$BACKUP_DIR/database.sql.gz" | psql "$RESTORE_DATABASE_URL" -v ON_ERROR_STOP=1 après avoir préparé une base vide.

### Contrôle après restauration

1. Vérifiez db-check, le journal des migrations et la version du code qui correspond à la sauvegarde.
2. Vérifiez les propriétaires, droits et chemins des deux répertoires restaurés ; conservez les originaux tant que le contrôle n'est pas fini.
3. Démarrez une instance staging avec les chemins et la base restaurés.
4. Testez les téléchargements d'uploads, les images publiques, l'ouverture des documents de facturation, les parcours de compte et les flux qui lisent/écrivent des fichiers.
5. Vérifiez la santé applicative, les logs et un envoi email de test vers une adresse contrôlée.
6. Consignez date, commit, version DB, durée, taille des archives, sommes de contrôle, résultats et écarts constatés.

**Effet et retour arrière :** les commandes ci-dessus remplissent uniquement la base et les répertoires de staging indiqués. Si un contrôle échoue, arrêtez l'instance staging, conservez le rapport d'erreur, supprimez uniquement les ressources de staging après autorisation, puis recommencez depuis la dernière sauvegarde validée. La production n'est basculée qu'après décision explicite et plan de retour arrière.

### Exercice automatisé en CI

Le 2 janvier 2027, le script `scripts/check-backup-restore.sh` a réussi dans le workflow #53231115448 sur le commit `19130d5ccfe8b9dd892c314806e1cd91517f0e09`. Le test utilise la base PostgreSQL 17 jetable de GitHub Actions après migrations et seed : il réalise un `pg_dump`, restaure dans une base neuve via `pg_restore`, et vérifie les données restaurées. Il crée aussi deux archives synthétiques (uploads et factures), les extrait dans des répertoires neufs et vérifie leurs sommes SHA-256. Le log CI confirme : `Backup/restore smoke passed: PostgreSQL data, uploads archive, invoice archive, and SHA-256 checks.` Ce test prouve le round-trip technique en CI, mais pas la restauration des véritables volumes ni une restauration sur un hébergeur réel.

## État de validation

La présence d'un service de sauvegarde ou d'un export ne prouve pas qu'une restauration fonctionne sur un hébergeur réel. Le round-trip isolé PostgreSQL + archives fichiers synthétiques est validé par le workflow #53231115448 (2 janvier 2027). Les sauvegardes des volumes persistants réels et les restaurations sur VPS/Render/Vercel restent à configurer et à tester dans leurs environnements. Le dépôt ne fournit pas actuellement une sauvegarde automatisée de l'ensemble des volumes applicatifs ; cette partie doit être fournie par l'exploitation de la plateforme ou une stratégie externe.

## Anciennes sections — compatibilité

## Ce que ça suppose

Voir [Périmètre à sauvegarder](#perimetre-a-sauvegarder).

## Étapes

Voir les sections [Sauvegarde locale avec Docker Compose](#sauvegarde-locale-avec-docker-compose), [Render Postgres](#render-postgres) et [Restauration](#restauration).

## Résultat complet

Voir [État de validation](#etat-de-validation).