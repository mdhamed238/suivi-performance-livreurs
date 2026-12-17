# Suivi de performance des livreurs

Application de suivi quotidien des livreurs : saisie des tournées, liste filtrable, tableau de bord par livreur (synthèse, comparaison avec la période précédente, écart à l'objectif, graphiques) et statistiques sur une période choisie. L'énoncé est dans [`specs.md`](specs.md).

- **Backend** : Java 21, Spring Boot 4, Spring Data JPA, Flyway, PostgreSQL 17
- **Frontend** : Angular 22 (composants standalone, signals, formulaires réactifs), Chart.js pour les graphiques
- **Tests** : JUnit 6 + Testcontainers (PostgreSQL réel), Vitest côté Angular

## Aperçu

**Tableau de bord** : synthèse de la période, évolution quotidienne, écart de chaque livreur aux objectifs et tableau par livreur. Les livreurs sous objectif sont surlignés et l'indicateur en défaut est en rouge.

![Tableau de bord](docs/captures/tableau-de-bord.png)

**Saisie d'une tournée** : les incohérences sont signalées dès la saisie (ici, plus de colis livrés que prévu).

![Saisie d'une tournée](docs/captures/saisie.png)

**Liste des tournées**, filtrée par livreur et par période.

![Liste des tournées](docs/captures/tournees.png)

**Statistiques** sur une période choisie : taux de livraison par livreur, cumul de DNR et livreurs actifs sans tournée.

![Statistiques](docs/captures/statistiques.png)

## Lancement

Prérequis : Docker.

```bash
docker compose up --build
```

Puis ouvrir <http://localhost:4200>.

Au premier démarrage, la base est créée et remplie avec des **données de démonstration : 15 livreurs, environ 890 tournées sur les 90 derniers jours**. Chaque cas du tableau de bord y apparaît, et les résultats changent selon la période choisie :

| Livreur | Cas illustré (sur les 30 derniers jours, période par défaut) |
|---|---|
| Alice Martin | objectifs atteints ; hier, une journée sans colis prévu (taux « indéterminé » ce jour-là) |
| Bruno Petit | taux de livraison < 98 % sur 30 jours, mais correct sur 90 jours (dégradation récente) |
| Chloé Bernard | taux de photos conformes < 95 % |
| David Moreau | exactement 2 DNR (3 sur 90 jours) |
| Emma Leroy | inactive, partie il y a 20 jours |
| Farid Benali | taux de livraison **exactement 98 %** : non signalé |
| Gaëlle Robert | taux de photos **exactement 95 %** : non signalée |
| Hugo Lambert | recrue arrivée il y a 12 jours |
| Inès Garcia | sous les trois objectifs, au moins 3 DNR sur n'importe quel mois |
| Julien Faure | temps partiel (3 jours sur 7), 1 seul DNR : non signalé |
| Karim Haddad | actif mais absent depuis 40 jours : 0 jour travaillé, taux indéterminés, listé « sans tournée » |
| Léa Rousseau | inactive depuis 70 jours : visible seulement sur une période longue |
| Maxime Chevalier | résultats irréguliers : ~97 % de livraison, des DNR de temps en temps |
| Nadia Lefebvre | active mais en congé longue durée depuis 65 jours : 0 jour travaillé, listée « sans tournée » |
| Thomas Roux | livraison qui se dégrade peu à peu (100 % → ~95 %) et un DNR tous les 9 jours |

Sur la page **Statistiques** (par défaut le mois précédent), quel que soit le jour de création de la base : 3 à 4 livreurs sont sous 98 % de livraison, Inès et Thomas cumulent au moins 3 DNR, et Nadia est active sans aucune tournée.

Les dates sont calculées par rapport au jour de création de la base. Pour les régénérer : `docker compose down -v && docker compose up --build`.

## Développement

Dans trois terminaux, depuis la racine du projet :

```bash
docker compose up -d db                       # 1. PostgreSQL exposé sur localhost:5433
cd backend && ./mvnw spring-boot:run          # 2. API sur http://localhost:8080
cd frontend && npm install && npx ng serve    # 3. http://localhost:4200, /api redirigé vers le backend
```

## Tests

```bash
cd backend && ./mvnw test                  # nécessite Docker (Testcontainers)
cd frontend && npx ng test --watch=false
```

Avec OrbStack ou Colima, Testcontainers peut avoir besoin de `DOCKER_HOST` (par ex. `DOCKER_HOST=unix://$HOME/.orbstack/run/docker.sock`).

Les tests backend couvrent en particulier le calcul du tableau de bord : somme/somme plutôt que moyenne des taux journaliers, bornes incluses, division par zéro, valeurs limites (98 % et 95 % exactement, 2 DNR exactement), ainsi que toutes les règles de validation de la saisie.

## Base de données

Le script SQL complet est [`base-de-donnees.sql`](base-de-donnees.sql), à la racine du projet. Il crée les tables puis insère les données de démonstration. Pour l'exécuter sur une base PostgreSQL vide :

```bash
psql -d <base> -f base-de-donnees.sql
```

- `livreurs` : `id`, `nom`, `date_entree`, `actif`.
- `tournees` : `id`, `livreur_id`, `date_tournee`, `colis_prevus`, `colis_livres`, `dnr`, `photos_conformes`.
- Les règles de saisie sont aussi garanties en base. Des contraintes `CHECK` imposent des valeurs positives ou nulles, `colis_livres` ≤ `colis_prevus`, ainsi que `dnr` et `photos_conformes` ≤ `colis_livres`. Une contrainte `UNIQUE (livreur_id, date_tournee)` limite chaque livreur à une tournée par jour.

L'application n'a pas besoin de ce fichier : au démarrage, Flyway exécute les mêmes scripts, séparés en deux ([`V1__schema.sql`](backend/src/main/resources/db/migration/V1__schema.sql) et [`V2__seed.sql`](backend/src/main/resources/db/seed/V2__seed.sql)) pour que les tests chargent le schéma sans les données de démonstration. `base-de-donnees.sql` reprend ces deux scripts tels quels, et un test vérifie qu'il reste à jour.

## API

| Méthode | Chemin | Description |
|---|---|---|
| GET | `/api/livreurs?actif=` | Livreurs (filtre `actif` optionnel) |
| GET | `/api/tournees?livreurId=&from=&to=` | Tournées filtrées (tous les paramètres sont optionnels), de la plus récente à la plus ancienne |
| POST | `/api/tournees` | Saisie d'une tournée : 201, 400 (erreurs par champ) ou 409 (doublon) |
| GET | `/api/dashboard?from=&to=&livreurId=` | Indicateurs par livreur sur la période (`from` et `to` obligatoires) |
| GET | `/api/dashboard/evolution?from=&to=&livreurId=` | Totaux et taux jour par jour (366 jours au plus), jours sans tournée inclus |
| GET | `/api/dashboard/objectifs` | Seuils configurés (taux minimum, seuil de DNR) |
| GET | `/api/stats/taux-livraison?from=&to=` | Taux de livraison de chaque livreur ayant travaillé sur la période |
| GET | `/api/stats/dnr?from=&to=&min=3` | Livreurs ayant cumulé au moins `min` DNR (3 par défaut) |
| GET | `/api/stats/sans-tournee?from=&to=` | Livreurs actifs sans aucune tournée sur la période |

Dates au format ISO `yyyy-MM-dd`. Les erreurs suivent le format RFC 9457 (`ProblemDetail`), avec un objet `errors` `{ champ: message }` (en français) pour les erreurs de validation et les valeurs mal formées.

## Hypothèses retenues

Celles de l'énoncé :

- Les taux sont calculés sur les totaux de la période (somme des livrés / somme des prévus), pas en moyenne des taux journaliers.
- Validation à la saisie : entiers positifs ou nuls, `colis_livres` ≤ `colis_prevus`, `dnr` ≤ `colis_livres`, `photos_conformes` ≤ `colis_livres`.
- Les bornes de période sont incluses.
- Un taux non calculable (division par zéro) est affiché « indéterminé ».
- Un livreur est signalé s'il remplit au moins une des trois conditions.

Ajoutées dans cette implémentation :

- **Une tournée par livreur et par jour** (contrainte d'unicité), donc « jours travaillés » = nombre de tournées. Une deuxième saisie pour le même jour est refusée (409).
- Un jour sans colis prévu compte quand même comme un jour travaillé.
- **Un taux indéterminé ne déclenche jamais d'alerte.**
- Les alertes sont calculées sur les valeurs exactes. Les taux sont affichés tronqués à 2 décimales (97,996 % s'affiche « 97,99 % ») pour ne jamais montrer un seuil atteint à tort.
- La date de tournée ne peut être ni dans le futur ni antérieure à la date d'entrée du livreur.
- **Livreurs inactifs** : absents du formulaire de saisie (et refusés par l'API), mais conservés dans l'historique et dans le tableau de bord s'ils ont travaillé sur la période.
- Le tableau de bord liste aussi les livreurs actifs sans tournée sur la période (0 jour, taux indéterminés), s'ils étaient déjà entrés à la fin de la période.
- Le tableau de bord s'ouvre sur les 30 derniers jours.
- « Aujourd'hui » s'entend à l'heure de Paris.
- Les règles de validation sont appliquées dans le formulaire, dans l'API et en base (contraintes `CHECK`).

## Statistiques

La page **Statistiques** répond aux trois questions sur une période choisie (par défaut le mois précédent) :

1. le taux de livraison de chaque livreur (total des colis livrés / total des colis prévus) ;
2. les livreurs ayant cumulé au moins N DNR (seuil modifiable, 3 par défaut) ;
3. les livreurs actifs n'ayant effectué aucune tournée (un livreur entré après la période est indiqué comme tel).

Les requêtes correspondantes, ici pour novembre 2026 et la semaine du 1er au 7 décembre 2026 :

```sql
-- 1. Taux de livraison par livreur en novembre 2026
SELECT l.nom,
       ROUND(SUM(t.colis_livres)::numeric / NULLIF(SUM(t.colis_prevus), 0), 4) AS taux_livraison
FROM livreurs l
JOIN tournees t ON t.livreur_id = l.id
WHERE t.date_tournee BETWEEN DATE '2026-11-01' AND DATE '2026-11-30'
GROUP BY l.id, l.nom
ORDER BY l.nom;

-- 2. Livreurs ayant cumulé au moins 3 DNR en novembre 2026
SELECT l.nom, SUM(t.dnr) AS nb_dnr
FROM livreurs l
JOIN tournees t ON t.livreur_id = l.id
WHERE t.date_tournee BETWEEN DATE '2026-11-01' AND DATE '2026-11-30'
GROUP BY l.id, l.nom
HAVING SUM(t.dnr) >= 3
ORDER BY nb_dnr DESC, l.nom;

-- 3. Livreurs actifs sans aucune tournée du 1er au 7 décembre 2026
SELECT l.nom
FROM livreurs l
WHERE l.actif
  AND NOT EXISTS (SELECT 1 FROM tournees t
                  WHERE t.livreur_id = l.id
                    AND t.date_tournee BETWEEN DATE '2026-12-01' AND DATE '2026-12-07')
ORDER BY l.nom;
```

`NULLIF` évite la division par zéro : un livreur sans colis prévu a un taux indéterminé (`NULL`) plutôt qu'une erreur.

## Choix techniques

- **Calcul du tableau de bord en SQL** : une seule requête agrège par livreur (`SUM`, `NULLIF` pour la division par zéro, `LEFT JOIN` pour garder les livreurs sans tournée) et calcule les alertes. Les seuils (98 %, 95 %, 2 DNR) sont dans `application.yml` (`objectifs.*`) et passés en paramètres.
- **JPA** pour la lecture et l'écriture simples, **Flyway** pour le schéma et les données de démonstration (dossier `db/seed`, non chargé par les tests).
- **Validation en trois couches** : formulaire Angular, Bean Validation avec une contrainte de classe pour les règles entre champs, et contraintes en base.
- **Tests sur un vrai PostgreSQL** (Testcontainers) pour valider le SQL tel qu'il tourne en production.
- **Interface volontairement sobre**, sans bibliothèque UI, puisque le design n'est pas évalué. Chart.js est la seule dépendance ajoutée, chargée uniquement avec le tableau de bord.
- **Analyses côté client quand c'est possible** : la synthèse, la comparaison avec la période précédente (un second appel à `/api/dashboard`) et l'écart à l'objectif sont calculés à partir des lignes déjà reçues. Seules l'évolution quotidienne et les objectifs ont leur propre point d'accès.

## Pistes d'amélioration

- Authentification et rôles
- Gestion des livreurs (création, désactivation)
- Modification et suppression des tournées
- Pagination de la liste
