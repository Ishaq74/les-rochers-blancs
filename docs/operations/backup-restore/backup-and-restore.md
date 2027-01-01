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

## Render Postgres

Les fonctions PITR et exports logiques dépendent du plan de la base. Les bases Free n'ont pas de sauvegardes gérées et expirent après 30 jours selon la documentation Render vérifiée le 29 décembre 2026. Les exports logiques sont conservés sept jours ; téléchargez-les pour une conservation plus longue. Voir [Postgres Render](../../deployment/render/reference/postgres.md).

Les disques persistants Render reçoivent automatiquement un snapshot toutes les 24 heures ; ils sont conservés sept jours dans la même région. Une restauration de snapshot remplace l'état entier du disque, et toutes les écritures postérieures à ce snapshot sont perdues. Ce mécanisme est utile pour une récupération courte, mais ne remplace pas une copie indépendante à long terme. Le disque persistant doit donc être sauvegardé séparément de Postgres si les fichiers utilisateurs ou factures y sont stockés. Ne présumez pas que le backup de la base inclut le disque. Source : [Render Persistent Disks](https://render.com/docs/disks#disk-snapshots), vérifié le 29 décembre 2026.

## Restauration

1. Choisissez un environnement isolé et une base cible vide ou dédiée.
2. Restaurez la base à partir de PITR ou d'un export, en vérifiant précisément la cible. Une commande de restauration peut remplacer ou supprimer des objets existants.
3. Restaurez les répertoires d'uploads et de factures depuis leurs sauvegardes correspondantes.
4. Vérifiez les permissions et les chemins configurés.
5. Appliquez les migrations nécessaires vers l'avant, puis exécutez `pnpm db:check`.
6. Testez les téléchargements, les images publiques, les factures et les parcours de compte.
7. Consignez la durée de restauration et les pertes éventuelles.

## État de validation

La présence d'un service de sauvegarde ou d'un export ne prouve pas qu'une restauration fonctionne. La restauration doit être testée régulièrement dans un environnement isolé. Le dépôt ne fournit pas actuellement une sauvegarde automatisée de l'ensemble des volumes applicatifs ; cette partie doit être fournie par l'exploitation de la plateforme ou une stratégie externe.

## Anciennes sections — compatibilité

## Ce que ça suppose

Voir [Périmètre à sauvegarder](#perimetre-a-sauvegarder).

## Étapes

Voir les sections [Sauvegarde locale avec Docker Compose](#sauvegarde-locale-avec-docker-compose), [Render Postgres](#render-postgres) et [Restauration](#restauration).

## Résultat complet

Voir [État de validation](#etat-de-validation).