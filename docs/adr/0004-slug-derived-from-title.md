# Slug dérivé du titre, jamais saisi à la main

Tous les formulaires d'administration (blog, catégories, prestations, chambres, suppléments, menus, partenaires, pages CMS) remplissent le slug depuis le titre — la traduction française quand le formulaire est multilingue — via un seul comportement partagé branché par `data-slug-form` / `data-slug-source` / `data-slug-target`. Le champ reste éditable.

Le slug est dérivé à la création et **préservé lors d'une modification du titre** : les URL, canonicals, JSON-LD, avis et commentaires sont indexés par slug, donc le régénérer à chaque édition casserait des liens publiés. L'administrateur peut le corriger manuellement ; un `reset` du formulaire réactive la génération automatique.

Contrairement à `Ishaq74/atlaselle`, qui ne garde que `[a-z0-9]` et produit un slug vide pour un titre arabe ou chinois, nous conservons les lettres et chiffres Unicode (`\p{L}\p{N}`). Le site publie en `fr/en/ar/zh` : un slug vide perdrait l'adresse lisible du contenu. Quand le titre ne contient aucun caractère utilisable, le helper renvoie `element` plutôt qu'une chaîne vide — un dernier recours explicite, pas la règle pour les titres arabes ou chinois, qui produisent des slugs lisibles dans leur langue. La validation de `savePage` et le contrôle du formulaire CMS acceptent donc les mêmes caractères.

**Considered Options** : champ slug saisi manuellement partout (rejeté : source d'erreurs et de slug vides) ; copier le `slugify` latin d'atlaselle (rejeté : casse les titres arabe et chinois) ; régénérer le slug à chaque édition du titre (rejeté : casse les URL publiées).
