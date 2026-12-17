-- Suivi de performance des livreurs : script SQL complet (PostgreSQL).
-- 1. Création des tables. 2. Données de démonstration.
--
-- Exécution sur une base vide : psql -d <base> -f base-de-donnees.sql
--
-- Il reprend tels quels, dans cet ordre, les deux scripts Flyway exécutés au démarrage du backend :
--   backend/src/main/resources/db/migration/V1__schema.sql
--   backend/src/main/resources/db/seed/V2__seed.sql
-- Ce sont eux la source : toute modification s'y fait, puis se recopie ici.
-- Un test backend (ScriptBaseDeDonneesTest) vérifie que ce fichier est à jour.

-- ============================================================================
-- 1. Création des tables
-- ============================================================================

CREATE TABLE livreurs (
  id          BIGSERIAL PRIMARY KEY,
  nom         VARCHAR(100) NOT NULL,
  date_entree DATE         NOT NULL,
  actif       BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE tournees (
  id               BIGSERIAL PRIMARY KEY,
  livreur_id       BIGINT  NOT NULL REFERENCES livreurs(id),
  date_tournee     DATE    NOT NULL,
  colis_prevus     INTEGER NOT NULL CHECK (colis_prevus >= 0),
  colis_livres     INTEGER NOT NULL CHECK (colis_livres >= 0 AND colis_livres <= colis_prevus),
  dnr              INTEGER NOT NULL CHECK (dnr >= 0 AND dnr <= colis_livres),
  photos_conformes INTEGER NOT NULL CHECK (photos_conformes >= 0 AND photos_conformes <= colis_livres),
  CONSTRAINT uq_tournee_livreur_jour UNIQUE (livreur_id, date_tournee)
);

CREATE INDEX idx_tournees_date ON tournees (date_tournee);

-- ============================================================================
-- 2. Données de démonstration
-- ============================================================================

-- Données de démonstration : 15 livreurs, 90 derniers jours (CURRENT_DATE - 89 .. CURRENT_DATE).
--
-- Les valeurs sont déterministes : elles dépendent de la position du jour dans la fenêtre (i = 0 pour le
-- plus ancien, 89 pour aujourd'hui) et d'un « bruit » h dérivé de hashtext(nom, i). Le jeu est donc le même,
-- relativement à la date du jour, quel que soit le jour de création de la base.
--
-- Profils (période par défaut du tableau de bord = 30 derniers jours) :
--   Alice Martin      excellente ; hier, journée à 0 colis prévus (taux indéterminé sur ce jour)
--   Bruno Petit       taux de livraison dégradé sur les 30 derniers jours (< 98 %), correct sur 90 jours
--   Chloé Bernard     taux de photos conformes ~91 % (< 95 %)
--   David Moreau      exactement 2 DNR sur 30 jours (3 sur 90 jours)
--   Emma Leroy        inactive, a quitté l'entreprise il y a 20 jours
--   Farid Benali      taux de livraison exactement 98 % : non signalé (seuil)
--   Gaëlle Robert     taux de photos exactement 95 % : non signalée (seuil)
--   Hugo Lambert      recrue arrivée il y a 12 jours
--   Inès Garcia       sous les trois objectifs
--   Julien Faure      temps partiel (3 jours sur 7), 1 seul DNR : non signalé
--   Karim Haddad      actif mais absent depuis 40 jours : 0 jour travaillé, taux indéterminés
--   Léa Rousseau      inactive depuis 70 jours : visible seulement sur une longue période
--   Maxime Chevalier  résultats irréguliers : ~97 % de livraison, des DNR de temps en temps
--   Nadia Lefebvre    active mais en congé longue durée depuis 65 jours : « active sans tournée »
--   Thomas Roux       livraison qui se dégrade peu à peu (100 % → ~95 %), un DNR tous les 9 jours
--
-- Statistiques (période par défaut = mois précédent) : quel que soit le jour de création, au moins
-- trois livreurs y sont sous 98 % de livraison, Inès et Thomas y cumulent au moins 3 DNR, et Nadia
-- y est active sans aucune tournée.
-- Chacun a un jour de repos hebdomadaire (i % 7 = r), sauf Julien qui ne travaille que 3 jours sur 7.

INSERT INTO livreurs (nom, date_entree, actif) VALUES
  ('Alice Martin',     DATE '2023-03-01',  true),
  ('Bruno Petit',      DATE '2024-01-15',  true),
  ('Chloé Bernard',    DATE '2022-09-05',  true),
  ('David Moreau',     DATE '2025-06-02',  true),
  ('Emma Leroy',       DATE '2021-04-12',  false),
  ('Farid Benali',     DATE '2024-05-20',  true),
  ('Gaëlle Robert',    DATE '2023-11-06',  true),
  ('Hugo Lambert',     CURRENT_DATE - 12,  true),
  ('Inès Garcia',      DATE '2025-02-03',  true),
  ('Julien Faure',     DATE '2024-09-16',  true),
  ('Karim Haddad',     DATE '2022-01-10',  true),
  ('Léa Rousseau',     DATE '2020-06-01',  false),
  ('Maxime Chevalier', DATE '2025-09-01',  true),
  ('Nadia Lefebvre',   DATE '2023-06-19',  true),
  ('Thomas Roux',      DATE '2024-03-04',  true);

WITH jours AS (
  -- p = colis prévus du jour (100 à 120)
  SELECT i, (CURRENT_DATE - 89 + i) AS d, 100 + (i % 5) * 5 AS p
  FROM generate_series(0, 89) AS i
),
base AS (
  SELECT l.id, l.nom, j.i, j.d, j.p, abs(hashtext(l.nom || ':' || j.i)) % 100 AS h
  FROM livreurs l CROSS JOIN jours j
)
INSERT INTO tournees (livreur_id, date_tournee, colis_prevus, colis_livres, dnr, photos_conformes)

-- Alice : tout livré, 98 %+ de photos conformes ; hier (i = 88) aucun colis prévu
SELECT id, d,
       CASE WHEN i = 88 THEN 0 ELSE p END,
       CASE WHEN i = 88 THEN 0 ELSE p END,
       0,
       CASE WHEN i = 88 THEN 0 ELSE p - h % 3 END
FROM base WHERE nom = 'Alice Martin' AND i % 7 <> 6

UNION ALL
-- Bruno : ~99,5 % pendant 60 jours, puis 4 colis non livrés par jour (~96 %) sur les 30 derniers
SELECT id, d, p,
       CASE WHEN i >= 60 THEN p - 4 ELSE p - h % 2 END,
       0,
       CASE WHEN i >= 60 THEN p - 4 ELSE p - h % 2 END
FROM base WHERE nom = 'Bruno Petit' AND i % 7 <> 0

UNION ALL
-- Chloé : livraison correcte, 8 à 11 photos non conformes par jour (~91 %)
SELECT id, d, p, p - h % 2, 0, p - h % 2 - 8 - h % 4
FROM base WHERE nom = 'Chloé Bernard' AND i % 7 <> 1

UNION ALL
-- David : tout livré, un DNR il y a 69, 24 et 11 jours
SELECT id, d, p, p,
       CASE WHEN i IN (20, 65, 78) THEN 1 ELSE 0 END,
       p - 1 - h % 2
FROM base WHERE nom = 'David Moreau' AND i % 7 <> 3

UNION ALL
-- Emma : a travaillé jusqu'à il y a 20 jours
SELECT id, d, p, p - h % 2, 0, p - h % 2
FROM base WHERE nom = 'Emma Leroy' AND i < 70 AND i % 7 <> 4

UNION ALL
-- Farid : 98 colis livrés sur 100 chaque jour, soit exactement 98 %
SELECT id, d, 100, 98, 0, 98
FROM base WHERE nom = 'Farid Benali' AND i % 7 <> 5

UNION ALL
-- Gaëlle : 95 photos conformes sur 100 livrés chaque jour, soit exactement 95 %
SELECT id, d, 100, 100, 0, 95
FROM base WHERE nom = 'Gaëlle Robert' AND i % 7 <> 2

UNION ALL
-- Hugo : arrivé il y a 12 jours, bons résultats
SELECT id, d, p, p - h % 2, 0, p - h % 2 - h % 3
FROM base WHERE nom = 'Hugo Lambert' AND i >= 77 AND i % 7 <> 2

UNION ALL
-- Inès : ~95 % de livraison, ~92 % de photos, un DNR environ tous les 6 jours (au moins 3 sur tout mois)
SELECT id, d, p, p - 5 - h % 2,
       CASE WHEN i % 6 = 2 THEN 1 ELSE 0 END,
       p - 5 - h % 2 - 7 - h % 2
FROM base WHERE nom = 'Inès Garcia' AND i % 7 <> 1

UNION ALL
-- Julien : temps partiel, un DNR il y a 59 jours et un il y a 26 jours
SELECT id, d, p, p - h % 2,
       CASE WHEN i IN (30, 63) THEN 1 ELSE 0 END,
       p - h % 2 - h % 2
FROM base WHERE nom = 'Julien Faure' AND i % 7 IN (0, 2, 4)

UNION ALL
-- Karim : bons résultats, puis absent (congé) depuis 40 jours
SELECT id, d, p, p - h % 2, 0, p - h % 2 - h % 2
FROM base WHERE nom = 'Karim Haddad' AND i < 50 AND i % 7 <> 3

UNION ALL
-- Léa : ~97 % de livraison et un DNR, partie il y a 70 jours
SELECT id, d, p, p - 3 - h % 2,
       CASE WHEN i = 5 THEN 1 ELSE 0 END,
       p - 3 - h % 2 - h % 3
FROM base WHERE nom = 'Léa Rousseau' AND i < 20 AND i % 7 <> 6

UNION ALL
-- Maxime : 0 à 6 colis non livrés (~97 %), quelques photos non conformes, un DNR un jour sur dix environ
SELECT id, d, p, p - h % 7,
       CASE WHEN h >= 90 THEN 1 ELSE 0 END,
       p - h % 7 - h % 4
FROM base WHERE nom = 'Maxime Chevalier' AND i % 7 <> 4

UNION ALL
-- Nadia : bons résultats, puis en congé longue durée depuis 65 jours (toujours active)
SELECT id, d, p, p - h % 2, 0, p - h % 2 - h % 2
FROM base WHERE nom = 'Nadia Lefebvre' AND i < 25 AND i % 7 <> 5

UNION ALL
-- Thomas : un colis non livré de plus tous les 15 jours (100 % → ~95 %) et un DNR tous les 9 jours,
-- y compris quand ce jour tombe sur son repos hebdomadaire (au moins 3 DNR sur toute fenêtre de 28 jours)
SELECT id, d, p, p - i / 15 - h % 2,
       CASE WHEN i % 9 = 4 THEN 1 ELSE 0 END,
       p - i / 15 - h % 2 - h % 3
FROM base WHERE nom = 'Thomas Roux' AND (i % 7 <> 6 OR i % 9 = 4);
