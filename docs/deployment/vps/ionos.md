# IONOS — périmètre et accès

Ce document précise ce que les sources IONOS du dépôt permettent d'affirmer. Le guide technique générique d'installation est [VPS Linux — Node standalone, systemd et Caddy](node-systemd.md), et la variante conteneurisée est [Docker Compose](docker-compose.md).

## Périmètre des sources disponibles

La recherche conservée dans [vps-ionos-primary.md](../../research/vps-ionos-primary.md) s'appuie sur des pages officielles `docs.ionos.com` qui décrivent IONOS Cloud : Data Center Designer (DCD), Virtual Data Centers et Compute Engine.

Ces sources documentent notamment :

- la création et le stockage de clés SSH dans le DCD ;
- l'association d'une clé à une VM Linux publique ;
- la création d'un serveur vCPU dans un Virtual Data Center ;
- les règles de firewall au niveau NIC et leurs libellés exacts dans le DCD.

Elles ne démontrent pas que la même interface, les mêmes menus ou la même procédure existent dans les offres VPS grand public IONOS.

## Avant de suivre une procédure IONOS spécifique

1. Identifiez le produit exact souscrit : IONOS Cloud Compute Engine ou VPS IONOS grand public.
2. N'utilisez les étapes DCD/Virtual Data Centers que si le compte et l'offre disposent réellement de cette interface.
3. Pour une offre VPS grand public, utilisez le panneau et le système d'exploitation fournis avec cette offre ; les libellés de la recherche Cloud ne doivent pas être transposés.
4. Une fois le serveur Linux accessible, utilisez le guide générique [Node/systemd/Caddy](node-systemd.md) ou [Docker Compose](docker-compose.md).

## Preuve et limite

La recherche IONOS est datée du 18 décembre 2026. Vérifiez les liens officiels et le périmètre de l'offre avant d'exécuter une instruction d'administration réseau ou de firewall.