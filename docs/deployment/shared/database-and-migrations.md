# PostgreSQL et migrations

## Connexion

L'application utilise PostgreSQL via Drizzle. La connexion est fournie par `DATABASE_URL`.

- Base locale : le Compose de développement démarre le service `db` et utilise généralement `sslmode=disable`.
- Base distante en production : définir explicitement `?sslmode=require` dans `DATABASE_URL`.
- La résolution TLS suit la priorité documentée dans [`PGSSLMODE`](../../operations/reference/PGSSLMODE.md) : paramètre `sslmode` de l'URL, puis `PGSSLMODE`, puis comportement par défaut selon hôte et environnement.

Ne jamais afficher une URL de connexion réelle dans un ticket, une capture ou un journal partagé.

## Séquence standard

Pour une base existante ou neuve, la séquence de déploiement utilisée par le dépôt est :

```bash
pnpm db:wait
pnpm db:baseline
pnpm db:migrate
pnpm db:check
```

- `db:wait` attend que PostgreSQL accepte les connexions.
- `db:baseline` est destiné à une base déjà existante dont le schéma est complet mais dont le journal Drizzle est vide. Il ne doit pas servir à contourner une migration échouée.
- `db:migrate` applique les migrations versionnées.
- `db:check` vérifie la connexion et l'état attendu de la base.

Sur une base neuve, le baseline ne remplace pas les migrations : `db:migrate` doit créer le schéma.

## Règles de sécurité

1. Sauvegarder la base avant toute migration qui modifie un schéma de production.
2. Tester la migration sur une base jetable ou de préproduction lorsque c'est possible.
3. Ne jamais utiliser `drizzle-kit push` comme substitut improvisé au processus de migration versionné.
4. Ne pas lancer deux migrations concurrentes sur la même base.
5. Conserver les journaux de migration et le résultat du contrôle après déploiement.

## Limite importante

La présence de commandes dans le dépôt et leur passage en CI ne prouvent pas que le mécanisme de migration d'un hébergeur les exécute dans le bon conteneur. Vérifier explicitement les fichiers disponibles dans l'image, les permissions réseau et la séquence de démarrage de chaque plateforme. Pour Render, voir [le parcours Render](../render/README.md) et les limites connues.