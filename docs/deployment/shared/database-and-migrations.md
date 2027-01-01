# PostgreSQL et migrations

## Connexion

L'application utilise PostgreSQL via Drizzle. La connexion est fournie par `DATABASE_URL`.

- Base locale : le Compose de développement démarre le service `db` et utilise généralement `sslmode=disable`.
- Base distante en production : définir explicitement `?sslmode=require` dans `DATABASE_URL`.
- La résolution TLS suit la priorité documentée dans [`PGSSLMODE`](../../reference/runtime-configuration.md#postgresql-ssl-mode) : paramètre `sslmode` de l'URL, puis `PGSSLMODE`, puis comportement par défaut selon hôte et environnement.

Ne jamais afficher une URL de connexion réelle dans un ticket, une capture ou un journal partagé.

## Séquence standard

La séquence logique est : attendre PostgreSQL, appliquer un baseline uniquement si le schéma historique le requiert, appliquer les migrations puis contrôler la connexion. Pour un shell où les variables sont déjà exportées :

```bash
pnpm exec tsx scripts/db-wait.ts
pnpm exec tsx scripts/db-baseline.ts
pnpm exec drizzle-kit migrate
pnpm exec tsx scripts/db-check.ts
```

- `db:wait` attend que PostgreSQL accepte les connexions et lit `DATABASE_URL` depuis l'environnement du processus ; son alias `pnpm db:wait` ne charge pas automatiquement `.env`.
- `db:baseline` est destiné à une base déjà existante dont le schéma est complet mais dont le journal Drizzle est vide. Il ne doit pas servir à contourner une migration échouée.
- `db:migrate` applique les migrations versionnées et exige `DATABASE_URL` dans l'environnement lu par `drizzle.config.ts`.
- `db:check` vérifie la connexion et l'état attendu de la base.

Sur une base neuve, le baseline ne remplace pas les migrations : `db:migrate` doit créer le schéma.

## Chargement des variables : attention aux alias pnpm

Les alias suivants du `package.json` appellent explicitement `tsx --env-file=.env` : `pnpm db:baseline`, `pnpm db:check`, `pnpm db:seed`, `pnpm seed:admin` et `pnpm check:migrations`. Ils exigent donc un vrai fichier `.env` à la racine. Un `env_file:` Docker Compose ou une directive systemd `EnvironmentFile=` injecte des variables dans le processus, mais ne crée pas ce fichier.

Quand les variables sont fournies par un gestionnaire de secrets, un fichier système ou un environnement hébergé, exécutez directement les scripts avec `pnpm exec` comme dans l'exemple ci-dessus. Dans Docker Compose, le service `migrate` monte explicitement `.env` dans le conteneur ; ce n'est pas le cas du service `seed-admin` (voir [le guide Compose](../vps/docker-compose.md#bootstrap-administrateur-point-non-valide)).

## Règles de sécurité

1. Sauvegarder la base avant toute migration qui modifie un schéma de production.
2. Tester la migration sur une base jetable ou de préproduction lorsque c'est possible.
3. Ne jamais utiliser `drizzle-kit push` comme substitut improvisé au processus de migration versionné.
4. Ne pas lancer deux migrations concurrentes sur la même base.
5. Conserver les journaux de migration et le résultat du contrôle après déploiement.

## Limite importante

La présence de commandes dans le dépôt et leur passage en CI ne prouvent pas que le mécanisme de migration d'un hébergeur les exécute dans le bon conteneur. Vérifier explicitement les fichiers disponibles dans l'image, les permissions réseau et la séquence de démarrage de chaque plateforme. Pour Render, voir [le parcours Render](../render/README.md) et les limites connues.