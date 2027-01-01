# Renseigner les mentions légales

Ce guide décrit la mise à jour du contenu publié depuis le back-office. Il ne constitue pas un avis juridique ni une validation des identifiants de l'entreprise.

## Étapes

1. Connectez-vous à `/admin` avec un compte administrateur.
2. Modifiez le contenu légal dans le CMS et enregistrez.
3. Vérifiez chaque langue publiée, puis ouvrez la page publique correspondante.
4. Vérifiez les informations structurées qui dépendent de l'identité de l'émetteur, notamment les champs de facturation alimentés par `INVOICE_ISSUER_*`.
5. Faites confirmer les mentions, l'adresse, les identifiants SIREN/TVA et les informations obligatoires par le propriétaire. Les valeurs d'exemple dans le dépôt ne sont pas une preuve de conformité actuelle.
6. Ne modifiez pas les fichiers `src/database/data/*.data.ts` pour corriger le contenu de production et ne relancez pas le seed pour appliquer une correction éditoriale.

## Vérification

```bash
curl -fsS https://<DOMAINE_PUBLIC>/<CHEMIN_LEGAL>
```

Le contenu est corrigé dans le CMS. La validation juridique et fiscale reste une responsabilité distincte de la mise à jour technique.

## Anciennes sections — compatibilité

## Ce que ça suppose

Voir [Étapes](#etapes).

## Résultat complet

Voir [Vérification](#verification).