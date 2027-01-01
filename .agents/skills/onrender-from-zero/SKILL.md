---
name: onrender-from-zero
description: Reconstruire volontairement un environnement Render existant (Postgres + Web Service) après sauvegardes testées, en suivant le runbook distinct et les sources vérifiées.
disable-model-invocation: true
---

# Onrender : reconstruire un environnement existant

Ce parcours est **destructif**. Il ne sert ni à la première installation, ni à une mise à jour normale.

## Sources obligatoires

1. Lis [Reconstruction Render](../../../docs/deployment/render/rebuild-existing.md).
2. Lis [l'index des références Render](../../../docs/deployment/render/reference/README.md) et les recherches de sources primaires dans [Research — Render](../../../docs/research/platforms/render/README.md).
3. Pour créer un environnement neuf sans supprimer de ressource existante, suis plutôt [Première installation Render](../../../docs/deployment/render/first-install.md).
4. Pour publier une nouvelle version en conservant les données, suis [Mise à jour Render](../../../docs/deployment/render/updates.md).

## Portes de sécurité avant toute suppression

- Identifier précisément le workspace, le service, la base, le disque et le domaine concernés.
- Vérifier l'existence des sauvegardes PostgreSQL **et** des fichiers persistants ; une sauvegarde DB seule ne couvre pas uploads/factures.
- Tester la restauration dans un environnement isolé et consigner le résultat.
- Vérifier que les sauvegardes sont indépendantes des ressources qui vont être supprimées.
- Consigner les identifiants des ressources, la fenêtre d'interruption, la stratégie DNS, les pertes possibles et le plan de retour arrière.
- Obtenir une confirmation explicite du propriétaire avant toute action destructive.

Ne jamais déduire qu'une sauvegarde est exploitable de sa seule existence. Ne jamais commencer par supprimer le service ou la base.

## Exécution assistée

Le propriétaire peut lancer l'assistant existant :

```bash
ENV_FILE=.env.render bash scripts/onrender-from-zero.sh
```

L'assistant interactif ne remplace pas les préconditions de sauvegarde et de confirmation ci-dessus. Il ne doit pas être exécuté tant que ces portes ne sont pas satisfaites.

## Vérification

Utilise les critères de [Vérification du déploiement](../../../docs/deployment/verification.md) et les commandes centrales dans [Commandes et scripts](../../../docs/reference/commands.md). Ne présente pas une reconstruction comme réussie sans vérifier base, fichiers, email, facturation, accès et domaine sur le nouvel environnement.

Si un libellé d'interface ou une valeur manque dans la documentation officielle actuelle, arrête-toi et demande au propriétaire. N'invente ni bouton, ni menu, ni variable injectée automatiquement. Les logs du tableau de bord Render ne sont pas accessibles ici ; demander le message exact plutôt que d'inférer une cause.
