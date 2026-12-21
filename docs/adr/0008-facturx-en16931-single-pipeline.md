# Factur-X EN 16931, pipeline d'émission unique

Toute facture est produite par un seul pipeline : un PDF/A-3 lisible et des données structurées conformes au profil **EN 16931** de Factur-X 1.10 / ZUGFeRD 2.6, générés depuis le même snapshot immuable que l'impression, l'aperçu et l'envoi par email. Aucune transmission à une plateforme agréée n'est effectuée pour l'instant, et aucune certification NF525 ou NF203 n'est revendiquée.

Le profil EN 16931 est retenu parce que MINIMUM et BASIC WL ne sont tolérés en France que jusqu'en septembre 2027 ; un pipeline unique évite de maintenir deux formats selon le type de client.

**Considered Options**
- MINIMUM / BASIC WL : rejeté — profils transitoires, non pérennes.
- EXTENDED : écarté pour l'instant — plus riche (prix TTC, montants nets) mais plus lourd à valider.
- Deux pipes B2B Factur-X / B2C PDF simple : rejeté — duplication du modèle et des tests.
- PDF simple sans XML structuré : rejeté — incompatible avec une émission Factur-X ultérieure sans réécriture.

**Consequences**
- Le snapshot expose les *business terms* EN 16931 : parties, dates, lignes, quantités, prix HT/TVA, totaux et conditions de paiement. L'identité légale du vendeur vient de `INVOICE_ISSUER_*`, jamais d'une valeur inventée par le pipeline.
- **Statut de validation au 19 décembre 2026** : les XSD CII et le Schematron EN 16931 officiels sont vendorisés dans `src/modules/invoicing/emission/schemas/`. La CI exécute le XSD avec `xmllint`, le Schematron avec Saxon HE et la structure PDF/A-3b avec VeraPDF. Les tests injectent une identité vendeur complète ; un test négatif vérifie aussi le rejet Schematron quand les identifiants exigés sont absents.
- `official-validation.ts` découvre les artefacts via `INVOICE_SCHEMAS_DIR`, `SAXON_CP` et `VERAPDF_PATH`. Une dimension n'est marquée `validated` que si son outil a réellement tourné ; une issue officielle bloque l'émission. Le rapport global `valid` ne devient vrai que si toutes les dimensions sont validées et `conformanceClaimed` reste `false`.
- L'image runtime Docker actuelle n'embarque pas Java, Saxon ou VeraPDF. Sans outils configurés, les dimensions correspondantes restent `unvalidated`, le document est produit avec `valid:false` et ne doit pas être présenté comme officiellement validé. L'activation sur chaque hôte est une étape de déploiement, pas une conséquence du succès de la CI.
- Les événements du cycle de vie sont journalisés (émission, avoir, annulation, envoi réussi ou `send_failed`) pour anticiper une éventuelle refonte ISCA si un encaissement en ligne arrive.
