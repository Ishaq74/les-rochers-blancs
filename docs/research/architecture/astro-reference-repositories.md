> Déplacé depuis `docs/research/reference-repos-astro.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Comparaison — repos Astro de référence

Date : 2026-12-10. Question : que faut-il emprunter à des projets Astro plus avancés pour **Les Rochers Blancs** (site hôtel-restaurant), sans importer ce qui est disproportionné ?

Sources : code lu directement sur GitHub via `gh api` (`git/trees/HEAD?recursive=1`, `contents/<path>`). Chaque affirmation est rattachée à son chemin dans le repo source. Le troisième repo cité s'appelle `polbotweb/polyweb` (pas `polywweb`).

## 1. Les trois repos

| Repo | Forme | Ce qui est structurant |
| --- | --- | --- |
| `Ishaq74/atlaselle` | Astro 7.4.2, SSR Node, Drizzle/Postgres 16, better-auth (orgs + RBAC), Starwind (49 composants), 4 langues + RTL, Vitest/Playwright/Pa11y (`astro.config.mjs`, `package.json`, `README.md`) | `src/core/modules/module-contract.ts` + `module-registry.ts` (contrat déclaratif, `assertModuleCapabilityProviders`), `src/core/admin/resource-contract.ts`, `src/lib/form-fallback/{adapters,define-action,handler}.ts` (même gestionnaire avec/sans JS), `src/smtp/{types,send}.ts` (un `ProviderSendFn`, retry, dead-letter), `src/database/loaders/site.loader.ts` (paramètres + horaires en cache), `src/database/data/manifest.ts` (ordre des seeds), `tests/unit/cms/module-boundaries.test.ts` |
| `Ishaq74/atomic` | Astro 7.3.1, SSR Node, Drizzle/pg, better-auth, Tailwind/Starwind, `src/core/` (contrats) + `src/modules/blog/`, 4 langues + RTL (`README.md`, `astro.config.mjs`, `package.json`) | `src/core/modules/module-contract.ts`, `src/core/admin/{resource,filter}-contract.ts`, `src/core/search/contract.ts`, `src/lib/store.ts` (`CacheStore`/`RateLimitStore`), `src/database/cache.ts` (TTL, LRU/FIFO, coalescing), `src/database/env.ts` (un seul point `DB_ENV`), `src/lib/audit.ts`, `src/lib/auth-guards.ts` (accepte un `AstroContext` minimal, donc testable), `src/lib/cms/{capabilities,bootstrap}.ts` (ré-export, pas une seconde implémentation) |
| `polbotweb/polyweb` | Astro 7.4.12, SSR Node ou Vercel, Drizzle/Postgres 16, Effect 4, 60 migrations, 20+ domaines (`package.json`, `astro.config.mjs`, `src/core/modules/bootstrap.ts`, `src/database/migrations/`) | `src/lib/storage/{storage,index}.ts` (`StorageShape` + sélecteur d'env pur), `src/core/payments/provider.ts`, `src/core/search/contract.ts`, `src/lib/effect/db.ts` (`DbShape` injectable), `src/lib/http/request-context.ts` (résolution session/site bornée, dégradation gracieuse), `src/middleware.ts` (adaptateur mince), `src/lib/internal-link-resolver` via `src/lib/content/internal-link-resolver.ts`, `docs/architecture/cms-platform.md` (refuse le « folder theater ») |

Note : `polbotweb/polyweb:Caddyfile` indique explicitement être « repris de les-rochers-blancs ». Ces trois repos sont donc des versions plus mûres de la même famille, pas des modèles étrangers : la comparaison montre où ce dépôt pourrait aller, pas ce qu'il doit copier.

## 2. Convergences des trois repos

- **Une origine publique, un seul propriétaire** : `SITE_URL`/CSP/sitemap dérivés d'une seule source (`Ishaq74/atlaselle:astro.config.mjs`), configuration DB unique par environnement (`Ishaq74/atomic:src/database/env.ts`, `polbotweb/polyweb:src/database/env.ts`).
- **Contrats petits et validés à la déclaration** : `assertModuleCapabilityProviders`, `assertResourceCompatibility`, `assertSearchResourceDefinition` (`Ishaq74/atlaselle:src/core/modules/module-contract.ts`, `Ishaq74/atomic:src/core/admin/resource-contract.ts`, `polbotweb/polyweb:src/core/search/contract.ts`).
- **Un seam pour l'envoi de mail** : `ProviderSendFn` + implémentation unique (`Ishaq74/atomic:src/smtp/types.ts`, `src/smtp/send.ts`).
- **Gards testables** : `requireAuth`/`requireAdmin`/`requirePermission` avec contexte minimal injecté (`Ishaq74/atomic:src/lib/auth-guards.ts`, `polbotweb/polyweb:src/lib/auth-guards.ts`).
- **Lecture du site en cache** : paramètres, contact, horaires (`Ishaq74/atomic:src/database/loaders/site.loader.ts`, `Ishaq74/atlaselle:src/database/loaders/site.loader.ts`).
- **Middleware adaptateur, pas dieu** : `polbotweb/polyweb:src/middleware.ts` adapte `src/lib/http/request-context.ts`.
- **Conteneur non-root + healthcheck** : `Ishaq74/atomic:Dockerfile`, `polbotweb/polyweb:Dockerfile`.

## 3. À adapter ici (hôtel-restaurant)

1. **Origine/SSL/healthcheck en un seul module** : nez à nez avec `astro.config.mjs`, `src/auth/index.ts`, `src/db/index.ts`, `Caddyfile`, `docker-compose.yml`, `Dockerfile`. Les trois repos montrent qu'un seul point de vérité suffit — sans la machine à 15 capacités.
2. **Gards avec contexte injectable** (`Ishaq74/atomic:src/lib/auth-guards.ts`) pour `src/actions/index.ts` et `src/middleware.ts`.
3. **Un seam `sendEmail`** (`Ishaq74/atomic:src/smtp/types.ts`) plutôt que plusieurs providers éparpillés.
4. **Loaders site/contact/horaires en cache** (`Ishaq74/atomic:src/database/loaders/site.loader.ts`) — les horaires sont un besoin direct de l'hôtel.
5. **Un test de contrat minuscule** dans le style de `Ishaq74/atlaselle:tests/unit/cms/module-boundaries.test.ts`.
6. **Catalogue i18n validé** : le style `src/i18n/utils.ts` des repos, réduit aux langues du site.

## 4. À ne pas importer

- Registre 15 capacités / 20+ domaines / admin DSL (`Ishaq74/atlaselle:src/core/modules/*`, `polbotweb/polyweb:src/modules/`, `src/core/admin/resource-contract.ts`).
- Starwind complet, orgs/permissions/impersonation/2FA/passkey, révisions, locks, modération, notifications, outbox (`Ishaq74/atlaselle:src/core/{revision,locks,moderation,notifications}/`, `polbotweb/polyweb:src/lib/auth.ts`).
- Effect partout, Meilisearch/Pagefind, 60 migrations (`polbotweb/polyweb:src/lib/effect/*`, `src/lib/search/index.ts`).
- 4 langues + RTL et matrice CI 3 navigateurs / ~741 tests (`Ishaq74/atomic:.github/workflows/ci.yml`).

## 5. Relevé architectural local (candidats de creusement)

Scopé par YAGNI sur les hot spots de `git log -40` : `docker-compose.yml`, les fichiers de locale, `src/actions/index.ts`, `src/db/schema.ts`, `src/middleware.ts`, `src/auth/index.ts`, `src/db/index.ts`.

| Candidat | Force | Fichiers | friction |
| --- | --- | --- | --- |
| Origine publique / SSL / healthcheck | **Strong** | `astro.config.mjs`, `src/auth/index.ts`, `src/db/index.ts`, `Caddyfile`, `docker-compose.yml`, `Dockerfile`, `README.md`, `.env.example` | `site`, `trustedOrigins`, `APP_DOMAIN`, `SITE_URL` sans propriétaire ; healthcheck tripliqué et contradictoire (compose `/fr || true`, Dockerfile `/api/health`, README `/api/health`) ; `resolveSslMode()` défini puis `ssl: false` codé en dur |
| Politique de requête (rate limit, CSRF, gards) | **Strong** | `src/middleware.ts`, `src/actions/index.ts`, `BLOG_TODO.md` | deux limiteurs quasi identiques + cleanup, deux blocs session/admin, helpers purs non exportés, état module sans seam d'horloge ; BLOG_TODO prescrit une **troisième** copie pour les commentaires |
| Catalogue i18n validé | **Strong** | `src/lib/i18n.ts`, `src/i18n/locales/*.json`, `astro.config.mjs`, `src/pages/admin/blog.astro` | un `t()` qui manque renvoie silencieusement la clé ; 887/852/846/819 feuilles, `zh` manque `common.searchPlaceholder` utilisé ligne 61 ; liste de locales dupliquée en 3 endroits |
| Modèle de lecture blog localisé | Worth exploring | `src/db/schema.ts`, `src/actions/index.ts`, `BLOG_TODO.md`, `src/pages/admin/blog.astro` | `publishedAt`/`createdAt`, choix de traduction, vues et recherche dans deux actions énormes ; `getPublicBlogPosts` n'a pas d'appelant (test de suppression : ne supprime aucun comportement → prudence) ; BLOG_TODO périmé (`getPublicBlogPosts` dit manquant, `sql.raw()` dénoncé alors que `actions:899` utilise `inArray`) |
| Invalidation du cache des settings | Worth exploring | `src/lib/settings.ts`, `src/actions/index.ts`, `src/pages/[lang]/index.astro` | quatre caches TTL 60 s et six appels manuels à `invalidateSettingsCache()` ; un appel oublié = contenu public périmé ; les `catch` substituent silencieusement des données vides |

Aucun `GLOSSARY.md` ni ADR n'existe encore : les décisions prises au grilling pourront les créer paresseusement.

## 6. Inventaire fonctionnel (deuxième passe)

> État arrêté au 2026-12-10. Pour l'état après la tranche blog de décembre 2026, voir §7.

La première passe était architecturale. Celle-ci répond à la question des modules **blog, commentaires, avis/reviews, galeries et administration** ; tous les chemins ci-dessous ont été lus dans l'arbre GitHub HEAD via `gh api`.

| Concern | `Ishaq74/atlaselle` | `Ishaq74/atomic` | `polbotweb/polyweb` | Local (les-rochers-blancs) |
| --- | --- | --- | --- | --- |
| Blog | Complet : `src/database/schemas/blog.schema.ts`, `src/actions/blog/{post,category,tag,comment,review,gallery,moderation,…}.ts`, `src/pages/[lang]/blog/**`, `src/i18n/blog/{fr,en,es,ar}.ts`, tests `tests/{unit,integration,e2e}/blog*` | Complet : `blog.schema.ts`, `src/actions/blog/{post,category,tag,comment,review,gallery,lifecycle}.ts`, `src/pages/[lang]/admin/blog/**`, `src/i18n/blog/*`, `tests/e2e/blog.spec.ts` | Complet : `src/database/schemas/blog.schema.ts`, `src/actions/blog/*`, `src/pages/[lang]/blog/**`, `src/i18n/blog/*` | **Admin seulement** : `src/db/schema.ts:222-248`, actions `876-974`, `src/pages/admin/blog.astro`. Aucune page publique, aucune catégorie ; `getPublicBlogPosts`/`getPublicBlogPost` (`1652`, `1675`) n'ont pas d'appelant |
| Commentaires | `blogComments` + `blogCommentModerations`, `tripComments` ; `src/actions/blog/comment.ts` ; `BlogCommentSection.astro`, `AdminModerationQueue.astro` ; tests | `blogComments`, `src/actions/blog/comment.ts` (`createBlogComment`, `moderateBlogComment`), `CommentSection.astro` | Idem, `blogComments` avec `parentId`, `src/actions/blog/comment.ts`, `CommentThreadItem.astro`, invités rate-limités | **Modération seulement** : table `comments` (`src/db/schema.ts:254-265`), `approveComment`/`rejectComment` et le chargeur `listAdminComments`, `src/pages/admin/comments.astro`. Pas de `submitComment`, pas d'affichage public, pas de rate limit/honeypot |
| Avis / reviews / ratings | `blogPostReviews` (1–5 CHECK), `blogPostReviewHelpful`, `ratingAverage100/ratingCount` ; `src/actions/blog/review.ts` ; `StarRating.astro`, `ReviewSection.astro` ; `tests/e2e/blog-review-rating-a11y.spec.ts` | Même schéma, `createBlogReview`, `moderateBlogReview`, `voteBlogReviewHelpful`, `ReviewSection.astro` | Même schéma, `src/actions/blog/review.ts`, `tests/unit/blog-engagement-actions.test.ts` | **Absent** : aucune table, action, page ou clé i18n `reviews`/`ratings`/`avis` |
| Galeries / médias | `media.schema.ts` (WebP + alt i18n), `blogPostGalleries` ; `src/media/{upload,variants}.ts`, `src/actions/blog/gallery.ts`, `AdminMediaPage.astro`, `MediaGallery.astro` | `blogPostGalleries`, `src/media/*`, `src/actions/blog/gallery.ts`, `MediaPicker.astro` | Idem + `src/lib/storage/{storage,index}.ts` | **Présent** : `media` (`schema.ts:385-398`), `gallery_images` (`584-597`), `listGallery`/`saveGalleryImage`, `uploadMedia`, `src/pages/admin/media.astro`, onglets dans `admin/hotel.astro` et `admin/restaurant.astro`, sections publiques `RoomsSection.astro`/`RestaurantSection.astro`. Pas de page galerie autonome, pas d'onglet dans `rooms.astro` |
| Administration | `src/pages/[lang]/admin/**` (blog, médias, modération, site, rôles…), `src/core/admin/*`, `src/actions/admin/*` | Idem, + orgs | Très large : ~20 domaines, `src/pages/[lang]/admin/platform/**`, `admin/moderation.astro` | **Étendu** : 19 pages dans `src/pages/admin/`, gardé par `src/middleware.ts:99-147`, `adminGuard` sur les actions |

Deux points importants pour le périmètre :

- **`testimonial` / `feedback`** : dans les trois repos, `testimonial` n'est qu'un composant de présentation (`src/components/organisms/Testimonials/SideCarouselCards.astro`) avec du texte de démonstration — pas de schéma, d'action, d'admin ni de test. `feedback` n'existe pas comme fonctionnalité. Le mot « avis » correspond donc aux **reviews notées**, pas aux témoignages statiques.
- Les couches `src/core/**`, `src/lib/cms/**`, `src/components/atoms/**` et `src/media/**` sont de la machine générique ; le code fonctionnel se trouve dans les schémas, actions, pages et composants de domaine cités dans le tableau.

**Écarts locaux à combler si « toutes les features » inclut ces modules** : pages publiques du blog + catégories, soumission et affichage publics des commentaires (avec rate limit et honeypot), système d'avis notés complet, page galerie autonome (et onglet galerie dans `rooms.astro`), modération administrateur correspondante. `BLOG_TODO.md` est périmé sur deux points : `getPublicBlogPosts`/`getPublicBlogPost` existent déjà (`actions/index.ts:1652,1675`) et l'accusation de `sql.raw()` est fausse (`inArray` en `881-900`) ; le reste (catégories absentes, `marked` absent, pas de pages publiques) est exact.

## 7. État local après la tranche blog (2026-12-12)

Le tableau du §6 décrit l'avant-tranche. Ce qui est désormais livré et fusionné :

| Concern | État local | Où regarder |
| --- | --- | --- |
| Blog | Pages publiques `/[lang]/blog`, `/[lang]/blog/category/[slug]`, `/[lang]/blog/[...slug]`, catégories traduites, `BlogPosting` JSON-LD et cocon sémantique `fr/en/ar/zh` | `src/pages/[lang]/blog/`, `src/modules/blog/` |
| Seed | Données numérotées, manifeste ordonné et runner déterministe ; le rejeu remplace les lignes gérées par les clés naturelles du manifeste | `src/database/data/`, `scripts/seed-manifest.ts`, `tests/unit/database/seed-manifest.test.ts` |
| Commentaires | `submitComment` (honeypot) et `CommentThread` publics, modération admin | `src/modules/blog/actions`, `src/modules/blog/components/ui` |
| Avis / réactions | `post_reviews`, votes utiles, `post_reactions` (une réaction par compte), barre de partage | `src/db/schema.ts`, `drizzle/0000_init.sql` (migration initiale unique), `src/modules/blog/components/single` |
| SEO rédactionnel | Skill dédié, titres 60–80 caractères, intro Who/What/When/Where/Why | `.agents/skills/seo-writing/SKILL.md` |

La galerie autonome a elle aussi été complétée : textes alternatifs et légendes localisées, seed déterministe, JSON-LD `ImageGallery` et lien dans la navbar. Le carrousel de la section chambres utilisait déjà ces images. `BLOG_TODO.md` a été supprimé : ses points sont traités. Aucun écart fonctionnel documenté ne reste ouvert. Les conventions apprises sont désormais dans les skills `.agents/skills/{database,design-system,seo-writing}/`.

**Caveat ajouté après la revue des seeds du 29 décembre 2026 :** « déterministe » ne signifie pas « non destructif ». Le runner de ce dépôt supprime puis réinsère les lignes correspondant aux clés naturelles du manifeste ; un rejeu peut donc remplacer une personnalisation CMS portée par ces mêmes lignes. Les commandes et les préconditions de sauvegarde sont documentées dans [la référence des commandes](../../reference/commands.md) et [la note sur les données seed](../../operations/concepts/reference-data-and-seed.md). Ce correctif de lecture ne modifie pas le constat historique du 12 décembre.

## 8. DataView admin (2026-12-21)

Référence figée à `Ishaq74/atlaselle@e772774a0474818716f600a92f06b0fd432745c1` : `src/components/molecules/DataView/DataView.astro`, son barrel et `tests/unit/dataview-slots-contract.test.ts`. Le composant fournit les slots `toolbar-start`, `toolbar-end`, `list`, `table` et `cards`, un sélecteur Starwind, un breakpoint à 768 px et la persistance `atlaselle:admin:data-view`. La pagination reste chez l'appelant. Le seul portage nécessaire dans la primitive locale est le prop `label` de `SelectTrigger`, qui alimente son `aria-label`.

La reprise locale se limite à ce composant et à son contrat de slots : `AdminTable` adapte le modèle existant, tandis que les listes spécifiques composent `DataView` dans leur module. Le registre générique de ressources et de capacités d'Atlaselle reste explicitement hors périmètre (§4 et ADR 0003).
