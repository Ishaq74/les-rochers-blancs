# Routine de maintenance

Ce guide donne un cadre commun à Render, Vercel et VPS. Les menus, métriques, ports et capacités sont propres au fournisseur ; vérifiez la documentation officielle actuelle et l'offre réellement utilisée avant toute intervention.

## 1. Contrôle régulier du service

À une cadence définie par le propriétaire et la criticité du service :

- Examiner les journaux de l'application et de la plateforme ; rechercher les erreurs récurrentes, les redémarrages et les échecs de santé.
- Vérifier `GET /api/health` et confirmer que la réponse reflète une connexion PostgreSQL disponible. Ce contrôle ne teste pas SMTP, uploads, facturation ou authentification.
- Examiner l'utilisation de la base : connexions, stockage, latence, erreurs et limites du plan. Ne pas augmenter le nombre d'instances sans vérifier le cache local et les mécanismes de limitation de débit.
- Examiner l'espace et la croissance des volumes qui contiennent `UPLOADS_DIR` et `INVOICE_DOCUMENTS_DIR`. Le stockage local Vercel n'est pas durable ; ne pas supposer que les fichiers y survivent à une nouvelle exécution.
- Vérifier les sauvegardes PostgreSQL et la sauvegarde séparée des fichiers ; inscrire la date du dernier exercice de restauration complet.
- Vérifier les flux email qui doivent réellement délivrer des messages. `SMTP_PROVIDER=LOG` écrit une outbox locale et ne prouve pas une livraison.

## 2. Contrôle SMTP

`pnpm smtp:check` peut envoyer un email réel au destinataire défini par `SMTP_TEST_TO` ou, à défaut, à l'adresse expéditeur. Utilisez une boîte de test autorisée et prévenez le destinataire avant l'essai. La commande charge explicitement `.env` ; si les secrets sont injectés directement au processus et qu'aucun fichier n'existe, exportez-les puis lancez `pnpm exec tsx src/smtp/commands/smtp.check.ts`.

Contrôlez aussi le message reçu, les en-têtes, le nom d'expéditeur et les journaux du fournisseur. Un résultat local `LOG` signifie seulement que le message a été journalisé ; il ne signifie pas que l'email a été délivré.

## 3. Rotation des secrets

La rotation est une opération de changement coordonnée, pas un remplacement aveugle de valeurs.

1. Identifiez la variable, ses consommateurs, les services/environnements concernés et les opérateurs qui ont accès au secret.
2. Vérifiez la méthode de rotation du fournisseur et la possibilité de maintenir temporairement deux credentials, si le fournisseur la prend en charge. Ne supposez pas qu'une clé peut être dupliquée ou révoquée sans interruption.
3. Préparez une sauvegarde et une procédure de retour à la valeur précédente lorsque c'est techniquement possible.
4. Mettez à jour le gestionnaire de secrets de la plateforme, puis redéployez/redémarrez les services qui lisent cette valeur. Les secrets ne doivent jamais être placés dans Git, les tickets ou les commandes visibles.
5. Vérifiez les consommateurs : connexion DB, auth, livraison email, stockage et validation facture selon la variable modifiée.
6. Révoquez l'ancien secret seulement après validation du nouveau et consignez la date, l'environnement, les services concernés et le résultat.

Points d'attention spécifiques :

- `DATABASE_URL` : la rotation doit coordonner le mot de passe PostgreSQL, toutes les applications, les jobs de migration et les outils d'administration ; ne révoquez pas l'ancien credential avant que les consommateurs soient reconnectés.
- `BETTER_AUTH_SECRET` : évaluez l'effet sur les sessions actives et les cookies ; vérifiez le parcours de connexion après redéploiement et communiquez une éventuelle reconnexion aux utilisateurs.
- `SMTP_PASS`, `RESEND_API_KEY`, `BREVO_API_KEY` : testez la livraison avec le nouveau credential avant de révoquer l'ancien lorsque le fournisseur offre une période de chevauchement.
- `ADMIN_PASSWORD` / `ADMIN_PASSWORD_FILE` : ce sont des entrées du bootstrap one-shot, pas des variables de routine. Ne relancez pas `pnpm seed:admin` pour faire une rotation improvisée : si l'adresse existe déjà, le script met à jour son mot de passe, sans changer son rôle.

## 4. Mise à jour du runtime et des dépendances

1. Vérifiez les versions attendues dans `package.json`, le lockfile, le Dockerfile et le pipeline CI.
2. Préparez la mise à jour dans une branche et une PR ; examinez les notes de version et les changements incompatibles du runtime ou du fournisseur.
3. Installez selon le lockfile avec `pnpm install --frozen-lockfile`, puis faites passer l'audit de dépendances, `pnpm check:migrations`, `pnpm check`, les builds et smoke tests applicables.
4. Vérifiez les cibles séparément : build Node, build Vercel, et Docker/Compose si ce mode est utilisé. Un build d'une cible n'en valide pas une autre.
5. Déployez selon le runbook de la plateforme, vérifiez les parcours, et conservez un plan de retour arrière du code. Un rollback applicatif n'annule pas une migration SQL déjà appliquée.

Ne modifiez pas le seuil d'audit CI pour faire passer une mise à jour. Traitez les vulnérabilités avant de déclarer le pipeline vert.

## 5. Journaux, capacité et clôture

- Préservez les journaux utiles avant une rotation, une reconstruction ou un redémarrage qui pourrait les faire disparaître.
- Sur VPS Node/systemd, consultez le journal du service via `journalctl` et vérifiez les permissions du processus ; sur Docker, combinez `docker compose logs` avec les journaux de l'application ; sur un PaaS, utilisez les logs du fournisseur.
- Contrôlez séparément la capacité PostgreSQL et celle des volumes/fichiers. Une base saine ne signifie pas que le stockage de fichiers est disponible.
- Consignez le résultat, les écarts, les alertes suivies et la prochaine action. Si la maintenance détecte une indisponibilité ou une corruption, basculez vers [Corriger un incident en production](../incidents/production-incident.md).

## Limites de validation connues

Le dépôt ne configure pas à lui seul un système central d'alerting ou de rétention des logs pour toutes les plateformes. L'exécution de ce runbook ne prouve pas que les alertes, la rotation des secrets, la capacité ou la restauration ont été testées sur l'hébergement réel.
