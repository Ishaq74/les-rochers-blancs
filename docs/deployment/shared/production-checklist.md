# Checklist de mise en production

Cette liste est un contrôle avant déploiement, pas une preuve qu'un environnement réel a été testé.

## Configuration et sécurité

- [ ] `SITE_URL` correspond exactement au domaine public HTTPS.
- [ ] `BETTER_AUTH_SECRET` est aléatoire, propre à l'environnement et stocké dans le gestionnaire de secrets de la plateforme.
- [ ] `DATABASE_URL` pointe vers la bonne base ; TLS est explicitement configuré pour une base distante.
- [ ] Les variables obligatoires sont comparées à `.env.example`.
- [ ] Aucun secret n'est commité ou affiché dans les logs.
- [ ] Un fournisseur SMTP réel est configuré et testé si des flux email sont utilisés.
- [ ] Les identifiants vendeur de facturation sont vérifiés avant émission de factures.

## Base et fichiers

- [ ] La base est sauvegardée avant une migration risquée.
- [ ] La séquence de migration est exécutée une seule fois et son résultat est contrôlé.
- [ ] Les chemins uploads et factures pointent vers un stockage persistant.
- [ ] Les permissions de lecture/écriture sont vérifiées avec l'identité runtime.
- [ ] Les sauvegardes couvrent la base et les fichiers.
- [ ] Une restauration a été testée dans un environnement isolé.

## Application et réseau

- [ ] Le build correspond à l'adaptateur de la plateforme.
- [ ] L'application écoute sur l'interface et le port attendus.
- [ ] Le health check retourne un statut attendu.
- [ ] Le domaine, TLS et les proxys de confiance sont configurés.
- [ ] Les parcours critiques (connexion, email, upload, document de facturation) sont testés.

## Preuves à consigner

Pour chaque case validée, noter la date, l'environnement, le résultat et un lien vers le job ou le rapport. Ne pas cocher une case sur la seule base d'une procédure écrite ou d'un build CI qui ne couvre pas ce comportement.