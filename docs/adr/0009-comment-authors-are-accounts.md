# Auteurs de commentaires : des Account, pas des Guest

Les **Comment** et les **Review** ont pour auteur un **Account**. Un **Guest** est uniquement une personne qui visite le site sans être connectée : elle ne laisse plus de commentaire. Un Account peut éditer son propre commentaire, et toute édition remet son **ModerationState** à `pending` pour éviter de contourner la validation.

Le modèle anonyme historique (`authorName`/`authorEmail` seuls) ne permettait ni identité fiable ni édition contrôlée ; l'alignement sur l'authentification existante évite un mécanisme de jeton signé et rend l'édition auditable.

**Considered Options**
- Lien signé envoyé par email au guest : rejeté — dépend des credentials SMTP et donne une identité plus faible qu'un Account.
- Soumission anonyme conservée avec édition réservée aux comptes : rejeté — deux régimes d'auteur pour un même concept.

**Consequences**
- Le formulaire public de commentaire exige une session ; `authorId` est renseigné à la soumission.
- L'édition change le texte modéré, donc elle repasse par la file de modération.
