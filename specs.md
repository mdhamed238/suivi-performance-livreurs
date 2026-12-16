# Suivi de la performance des livreurs

## Contexte

Nous réalisons des tournées de livraison de colis (dernier kilomètre). Chaque jour, nous suivons la performance de chaque livreur : taux de livraison, DNR (colis déclarés livrés mais signalés non reçus par le client) et conformité des photos de livraison.

Les données sont enregistrées dans deux tables :

- `livreurs` (id, nom, date_entree, actif)
- `tournees` (id, livreur_id, date_tournee, colis_prevus, colis_livres, dnr, photos_conformes)

Une ligne de `tournees` correspond à une journée de travail d'un livreur. `photos_conformes` est le nombre de colis livrés avec une photo de livraison conforme.

## Description du projet

Réaliser une petite application, avec une base de données SQL, qui permet de suivre la performance des livreurs.

## Spécifications techniques

- Langage et framework : au choix.
- Base de données : SQL.
- Tables : `livreurs` et `tournees` telles que décrites dans le contexte.
- Le design n'est pas évalué : seul le fonctionnement compte.
- Durée indicative : environ 2 h 30.

## Spécifications fonctionnelles

L'application doit permettre de :

1. **Saisir les résultats d'une tournée** : livreur, date, colis prévus, colis livrés, DNR, photos conformes.
2. **Afficher la liste des tournées**, avec un filtre par livreur et par période.
3. **Afficher un tableau de bord par livreur**, sur une période choisie :
   - nombre de jours travaillés
   - taux de livraison
   - nombre de DNR
   - taux de photos conformes (photos conformes / colis livrés)
4. **Mettre en évidence les livreurs sous les objectifs** sur la période :
   - taux de livraison inférieur à 98 %
   - taux de photos conformes inférieur à 95 %
   - ou au moins 2 DNR

## Définitions

- **Taux de livraison** : total des colis livrés divisé par le total des colis prévus.
- **Taux de photos conformes** : photos conformes divisé par colis livrés.
- **DNR** : colis déclarés livrés mais signalés non reçus par le client.

## Hypothèses retenues (non précisées dans l'énoncé)

À adapter selon les choix faits dans l'implémentation.

- Les taux sont calculés sur les totaux de la période (somme des livrés sur somme des prévus), pas en moyenne des taux journaliers.
- Validation à la saisie : valeurs entières positives ou nulles, `colis_livres` ≤ `colis_prevus`, `dnr` ≤ `colis_livres`, `photos_conformes` ≤ `colis_livres`.
- Les bornes de période sont inclusives.
- Un taux non calculable (division par zéro) est affiché comme indéterminé.
- Un livreur est signalé s'il remplit au moins une des trois conditions d'objectif.