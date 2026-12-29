# Disque persistant Render

L'application stocke les uploads et les documents de facturation dans le système de fichiers local. Sans disque persistant, les changements apportés au filesystem d'un service Render sont éphémères.

## Configuration de ce dépôt

Le Dockerfile définit :

- `UPLOADS_DIR=/app/storage/uploads`
- `INVOICE_DOCUMENTS_DIR=/app/storage/invoices`

Attachez le disque Render au chemin parent :

```text
/app/storage
```

Seuls les fichiers écrits sous ce chemin sont persistés. Ne montez pas le disque sur un chemin différent sans modifier aussi les variables runtime.

## Limites de la plateforme

Selon la documentation Render vérifiée le 29 décembre 2026 :

- Les disques sont disponibles pour les services payants compatibles.
- Un disque est accessible à une seule instance de service.
- Un service avec disque ne peut pas être mis à l'échelle sur plusieurs instances avec ce disque.
- Le disque n'est pas accessible pendant le build, la commande Pre-Deploy ni dans un one-off job.
- Ajouter un disque désactive les déploiements zero-downtime ; Render arrête l'ancienne instance avant de démarrer la nouvelle, ce qui entraîne une interruption.
- Seules les écritures sous le mount path sont conservées.

Vérifiez les limites actuelles dans [Persistent Disks](https://render.com/docs/disks) avant de choisir un plan ou d'organiser une bascule.

## Sauvegarde et snapshots Render

La documentation Render indique que les disques persistants reçoivent automatiquement un snapshot toutes les 24 heures ; les snapshots sont conservés sept jours dans la même région. Une restauration remplace l'état entier du disque par celui du snapshot : les changements postérieurs sont perdus et il n'est pas possible de restaurer seulement une partie du disque.

Ces snapshots sont utiles pour une récupération ponctuelle, mais ne remplacent pas une sauvegarde indépendante et de longue durée des uploads et des documents de facturation. Les sauvegardes PostgreSQL ne couvrent pas les fichiers du disque. Ajoutez une sauvegarde distincte vers un stockage hors du service et testez leur restauration.

Source de plateforme : [Persistent Disks — Disk snapshots](https://render.com/docs/disks#disk-snapshots) (revérifié le 29 décembre 2026).

## Vérification après déploiement

1. Téléversez un fichier de test.
2. Vérifiez sa lecture depuis l'application.
3. Effectuez un redémarrage/redéploiement contrôlé.
4. Vérifiez que le fichier est toujours accessible.
5. Supprimez le fichier de test après contrôle.

La validation CI actuelle ne teste pas un disque Render réel. Voir [Vérification](../verification.md).