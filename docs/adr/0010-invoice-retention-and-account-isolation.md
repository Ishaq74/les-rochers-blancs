# Archivage comptable dix ans et isolation de l'espace compte

Les **Invoice** émises sont conservées **dix ans à compter de la clôture de l'exercice** d'émission, dans un espace d'**archivage intermédiaire** séparé de la base active par une frontière logique. Aucune facture n'est modifiée ni supprimée pour cause d'archivage : seules les métadonnées de `invoice_archive` passent de `active` à `intermediate_archive`, avec `archivedAt` horodaté et `retentionUntil` figé à `YYYY-12-31`.

Les lectures de l'espace compte passent toutes par le lien explicite **Account → Customer** (`clients.user_id`). La correspondance d'adresse e-mail est un **repli legacy** : elle ne s'applique que si aucun Customer n'est lié au compte, et elle ignore les fiches qui portent un `user_id`. Ainsi une fiche liée à un autre Account ne peut jamais être exposée par une simple égalité d'e-mail. Les factures, devis, réservations et documents affichés sont filtrés par ce Customer résolu, et chaque téléchargement est journalisé (`account_document_accesses`, accès autorisé ou refusé) puis servi par une route `/api/account/...` distincte de `/uploads`.

L'état **annulé** d'une facture est dérivé du journal des corrections via `isInvoiceCancelled`, jamais d'un filtre sur `status` : une facture émise est immuable (ADR 0007), son annulation est un nouveau document et l'original reste visible.

**Considered Options**
- Supprimer les factures après dix ans : rejeté — la conservation légale et le droit à l'effacement du compte client doivent coexister, pas s'annuler.
- Un champ `archived` sur la table `invoices` : écarté — mélanger l'état d'archivage et le document immuable rend la frontière d'accès ambiguë ; une table dédiée porte la politique et les habilitations.
- Résoudre le Customer par e-mail d'abord : rejeté — une adresse partagée ou ancienne expose le dossier d'un autre Account (scénario CNIL S10).
- Filtrer les factures annulées par `status = 'cancelled'` : rejeté — contradiction avec l'immutabilité de la facture émise.

**Consequences**
- La durée de conservation est calculée au moment de la création de la métadonnée, d'après l'année d'émission du snapshot ; elle n'est jamais recalculée à la baisse.
- Le stockage des octets reste hors de l'arborescence publique (`storage/invoices`) ; le déplacement physique vers un dépôt dédié reste une option future, la séparation logique étant suffisante ici.
- Les journaux d'accès n'ont pas de clé étrangère : ils survivent à la suppression d'un Account ou d'un Customer.
- Les tests d'intégration utilisent deux Customers et deux Accounts : une fuite inter-comptes fait échouer la construction.
