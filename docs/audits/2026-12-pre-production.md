# Audit pré-production — 18 décembre 2026

> Archive historique. Ce document décrit l'état du dépôt et les preuves examinées le 18 décembre 2026 ; il ne constitue pas un verdict sur la branche actuelle ni une checklist active.

Date : 2026-12-18. Périmètre : dépôt entier, six axes audités en parallèle par des agents en lecture seule. Code applicatif : **aucune modification**. Vérification complémentaire directe : dernier run CI `#50206845032` = **success**, 27 étapes exécutées, aucune ignorée.

Verdict : **no-go tant que les points P1 ci-dessous ne sont pas traités ou explicitement acceptés**. Aucun défaut runtime P0 confirmé dans le code ; deux points sont étiquetés P0 par l'axe Tests car ils sont des portes de validation absentes de la CI, pas des bugs de production avérés.

## Suivi post-audit — 19 décembre 2026

Les constats ci-dessous restent l'audit historique du 18 décembre. Les correctifs suivants sont désormais dans le working tree :

- **Migration 0008** : les anciens statuts `cancelled` sont matérialisés en CreditNote d'annulation et InvoiceEvent avant la conversion de l'enum, sans réécrire la facture ni son snapshot. `tests/integration/invoice-status-migration.test.ts` applique réellement 0000–0007, injecte une facture historique avec le trigger actif, puis vérifie 0008, la continuité de numérotation, la conservation du document et l'immutabilité.
- **Identité vendeur et CI** : le workflow fournit TVA/SIREN au serveur de QA. Un test Saxon négatif exige `BR-CO-26` et `BR-S-02` quand ces identifiants manquent. Les diagnostics de `qa-smoke.mjs` affichent maintenant les erreurs d'action et `browser-deep.mjs` vérifie réellement émission et téléchargement admin avant l'isolation inter-comptes.
- **Proxy et rate limiting** : Compose possède un réseau Caddy dont l'IP fixe est allowlistée ; Render utilise `RENDER=true` et `CF-Connecting-IP` ; Vercel utilise l'adresse fournie par son adaptateur. Les entrées vides ou non-IP sont rejetées et une allowlist explicite garde la priorité.
- **Persistance** : Compose montre `invoices_data` et le runtime crée `/app/storage/invoices`. Le guide Render exige un Web Service payant avec disque `/app/storage` avant uploads/facturation et documente les limites de cette option.
- **Contenu et docs** : adresse du siège alignée sur les sources INSEE/RNE, JSON-LD limité à la rue dans `streetAddress`, ADR 0008 actualisé, guides SMTP/vendeur/Caddy/Render/Vercel alignés.
- **Preuves déjà obtenues localement** : migration sur base vierge et migration historique réussies ; `qa-smoke.mjs`, `browser-smoke.mjs` et `browser-deep.mjs` passent tous, y compris émission PDF, avoir, annulation et isolation inter-comptes.

Le verdict de mise en ligne reste **no-go tant qu'une CI complète n'est pas verte sur le SHA livré et que les contrôles manuels de l'hôte ne sont pas faits** : variables et provider SMTP réel, disque persistant, contrôles HTTP/Caddy sur Compose/VPS, confirmation des valeurs légales par le propriétaire. Les outils officiels Factur-X restent à configurer sur l'hôte si la validation officielle y est exigée. Les P2 listés dans l'audit historique restent du travail reportable, pas des éléments déclarés résolus ici.

## 1. Sécurité

**P1 — Rate limiting sur l'identité du proxy, pas sur le visiteur.** `src/core/intake-policy.ts:97` lit `TRUSTED_PROXY_IPS`/`TRUSTED_PROXIES` ; `:133-135` n'utilise les en-têtes de transfert que si le pair de la socket est dans cette liste. Or la variable n'est définie nulle part hors du code et d'un test (`git grep` : seulement `src/core/intake-policy.ts:97` et `tests/unit/intake-policy.test.ts:91`). Caddy proxifie vers `app:4321` (`docker-compose.yml:96-109`) : tous les visiteurs partagent donc un seul bucket. 10 échecs de connexion ou 3 inscriptions/réinitialisations peuvent verrouiller l'endpoint pour tout le monde pendant 15 minutes.

**P2 — Type MIME de upload déclaré par le client.** `src/modules/media/actions/index.ts:48-56,77-78` valide `file.type`/`file.size` et en déduit l'extension, sans contrôle d'octets magiques. Atténué par l'accès admin, les UUID serveur et `nosniff`.

**Informationnel — CSP avec `script-src 'self' 'unsafe-inline'`** (`src/middleware.ts:95`, `Caddyfile:15`), nécessaire aux scripts inline du projet.

Vérifié conforme : secret d'au moins 32 caractères, vérification d'email obligatoire en production et échec fermé du provider, origines de confiance limitées à `SITE_URL`, gardes admin sur toutes les actions et pages, CSRF same-origin, `no-store` sur les réponses privées, isolation des documents par `clientId`/`authorId`, UUID validés, SQL paramétré, protection traversal, aucun secret versionné, outbox LOG sans jeton.

## 2. Données et facturation

**P1 — Migration 0008 incompatible avec le trigger d'immutabilité sur une base existante.** `drizzle/0008_security_account_contact_scoping.sql:5` fait `UPDATE invoices SET status='sent' WHERE status='cancelled'`, alors que le trigger de `0001_invoicing_immutable_snapshot.sql:37` refuse tout `UPDATE` d'une facture émise. Sur une base contenant des `status='cancelled'`, la migration échoue. `check-migrations.ts:39-53` ne teste qu'une base vierge, donc la CI ne le détecte pas. L'énoncé contredit aussi ADR 0007 (immutabilité).

**P1 — Identifiants légaux du vendeur vides par défaut.** `src/modules/invoicing/emission/config.ts:15-16` renvoie `vatId: null` et `registrationId: null` sans `INVOICE_ISSUER_VAT_ID`/`INVOICE_ISSUER_SIREN`. Les valeurs réelles existent dans le seed (`02-site-settings.data.ts:12-13`) mais ces variables ne figurent pas dans les inventaires de déploiement. Sans elles, le XML omet BT-30/BT-31.

**P2 — Dérive documentaire ADR 0008** (encore « non validé » alors que XSD, Schematron et PDF/A sont désormais exécutés), **seed qui écrase les éditions admin** (`scripts/seed-manifest.ts:65-88` supprime puis réinsère par clés naturelles, y compris `site_settings` et `cms_content`), **validation officielle probablement inactive en prod** (aucun `INVOICE_SCHEMAS_DIR`/`SAXON_CP`/`VERAPDF_PATH` dans les configs de déploiement — le rapport reste honnêtement `valid:false`), et **contraintes append-only par convention** pour `credit_notes` et `account_document_accesses`.

Vérifié conforme : 9 fichiers SQL ↔ 9 entrées de journal, pas d'autre statement destructif, FKs restrict sur les documents, index partiel d'annulation unique, triggers d'immutabilité, annulation dérivée et non stockée comme statut, isolation des documents téléchargeables avec 404 sur refus.

## 3. CI, build, déploiement et docs

**P1 — Couverture `perfect-docs` sur-déclarée.** `scripts/check-ops-docs.ts:159-172` impose l'inverse du check Examples : tout bloc doit être marqué « non code », rien n'est compilé. La couverture `:114-115` ne vérifie qu'un sous-ensemble (7 commandes, 5 variables). Les checks Links, Cross-links et Redirects sont présents. L'affirmation « cinq checks » dans la documentation n'est donc pas exacte.

**P1 — Garde SMTP non global.** `assertEmailDeliveryAvailable` n'est appelé que dans `src/auth/index.ts:39-41`. `src/modules/contact/actions/index.ts:41` et `src/modules/invoicing/delivery/index.ts:140` appellent `sendEmail` directement : sans provider réel, la production écrit silencieusement dans l'outbox LOG et renvoie un succès. `.env.example:106-110` affirme à tort que tout flux d'email échoue.

**P2 — Dérive de versions dans README** (`1.5.6` vs `^1.7.30` pour better-auth, `4.2` vs `^4.3.5` pour Tailwind, absence de `.nvmrc` alors que `engines` accepte Node 22.23+), **téléchargements tiers** non vérifiés pour VeraPDF et Saxon (pas de checksum ni de retry sur VeraPDF/Caddy), **cible Vercel vérifiée seulement par le code de sortie du build**, **CSP décrite plus stricte qu'elle ne l'est**, **en-têtes Caddy réels non vérifiés** (documenté), et **deux homes pour la sémantique du cache HTML** (`README.md:170` vs `Caddyfile:26`).

## 4. I18N, accessibilité, SEO, contenu légal

**P1 — Adresse commerciale erronée dans le JSON-LD.** `src/modules/content/seo/index.ts:26-33` code en dur `Bourg-Saint-Maurice`, `Savoie`, `73700` et un lien Maps vers cette commune, alors que l'établissement est à Semnoz, Annecy, Haute-Savoie 74000 (`02-site-settings.data.ts:22`). Le produit mélange une rue d'Annecy et une commune de Savoie sur les quatre langues.

**P1 — Téléphone fictif dans les données structurées.** `src/pages/[lang]/index.astro:41` demande la clé de réglage `phone` alors que le seed définit `contact_phone` (`02-site-settings.data.ts:23`). Repli vers `+33 4 50 XX XX XX` (`fr.json:209`), émis comme `telephone`.

**P1 — Repli public « A definir ».** `src/pages/[lang]/legal/index.astro:23-30` utilise `'A definir'` quand les réglages manquent, et `src/modules/content/legal/loaders.ts:18-25` avale silencieusement les erreurs de réglages. Le guide A–Z exige justement l'absence de cette chaîne en prod.

**P1 — Affirmation de confidentialité contradictoire.** `fr.json:1359` (et miroirs) affirme « Aucun transfert hors de l'Union Européenne n'est effectué », contredit par cookies/embeds tiers décrits plus loin (`:1432`). Aucune conformité légale n'est certifiée par ailleurs.

**P2 —** Formulation du RCS et directeur de la publication à confirmer, médiateur présent en fr/en mais absent en ar/zh, soft 404 sur `/xx/`, origine de prod issue de l'alias déprécié `BETTER_AUTH_URL`, libellés d'accessibilité du menu mobile en anglais, `<track>` vide sans `src`, autoplay vidéo sans `prefers-reduced-motion`, sélecteur de langue qui perd la page courante.

Vérifié conforme : 4 catalogues × 1126 clés sans dérive, contraste AAA, skip link, `<dialog>` natif avec Échap/focus, hreflang par locale, robots, aucun placeholder non résolu dans le CMS légal seedé.

## 5. Standards, architecture, dette

**Aucun P0/P1.** Dettes P2 : guards morts dans `scripts/check-module-contracts.ts:80-87` (des noms d'actions supprimées sont encore interdits, donc le guard passe même en régression) et dépendance au texte de commentaires français pour autoriser des variantes, doc d'architecture périmée (`docs/architecture/target-structure.md`), `@opentelemetry/api` non importé, `VIEW_OPTIONS.list` inutilisé, statuts de modération et de réservation dupliqués en trois endroits, terme `Reaction` absent du glossaire, middle man dans `src/modules/blog/domain/index.ts:2`.

Vérifié conforme : aucun TODO/FIXME/HACK dans `src`, aucun secret ou artefact versionné à la racine, 14 contrats `module.ts` présents, aucun `db.select` dans les pages/composants.

## 6. Tests et seams

**P0 (portes de validation, pas bugs runtime) —** `scripts/qa-smoke.mjs` et `scripts/browser-smoke.mjs`, seuls parcours administrateurs authentifiés de bout en bout (émission, avoir, annulation, archivage, conversion, modération), ne sont appelés par aucun workflow. `prod-smoke.mjs:478-483` émet « A definir » avec `note()` au lieu de `check()` : la porte de prod peut passer avec des identités légales fictives.

**P1 —** `tests/integration/auth-flows-deep.test.ts:73-110` recrée une instance Better Auth au lieu de tester la configuration réelle de `src/auth/index.ts` ; plusieurs tests « deep » mockent `astro:actions` et appellent les handlers avec un `adminCtx` fabriqué, donc l'autorisation de route n'est pas prouvée ; `qa-smoke.mjs:155,348-350` saute silencieusement les checks admin si les identifiants manquent — la CI les fournit mais n'exécute pas le script.

**P2 —** assertions tautologiques (`browser-deep.mjs:478,573`), assertions de détail d'implémentation, nettoyage DB partiel (`browser-deep.mjs:611-616` ne supprime pas users/clients/invoices), tests de validation officielle conditionnés à la présence des outils (verts en CI, ignorés localement).

Vérifié conforme : sitemap, i18n, interpolation légale, uploads, isolation des comptes.

## Décision

| Élément | État |
|---|---|
| Défaut runtime P0 confirmé | Aucun |
| Portes P0 absentes de la CI | 2 (parcours admin E2E, « A definir » non bloquant) |
| P1 à traiter ou accepter explicitement | 9 |
| CI au moment de l'audit | `#50206845032` success |

**No-go** tant que les P1 ne sont pas traités. Ordre recommandé : (1) `TRUSTED_PROXY_IPS` ou correction de la résolution d'IP client derrière proxy ; (2) migration 0008 ; (3) garde SMTP global ; (4) JSON-LD adresse/téléphone ; (5) intégrer les deux smoke admin en CI et rendre « A definir » bloquant ; (6) corriger les affirmations de docs sur-déclarées. Les dettes P2 peuvent être traitées après mise en ligne.
