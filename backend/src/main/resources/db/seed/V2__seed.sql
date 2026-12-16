-- Données de démonstration : 30 derniers jours (CURRENT_DATE - 29 .. CURRENT_DATE).
-- Chaque cas du tableau de bord y apparaît :
--   Alice : objectifs atteints (+ une journée à 0 colis prévus -> taux indéterminé sur ce jour)
--   Bruno : taux de livraison < 98 %
--   Chloé : taux de photos conformes < 95 %
--   David : exactement 2 DNR
--   Emma  : livreuse inactive avec un historique

INSERT INTO livreurs (nom, date_entree, actif) VALUES
  ('Alice Martin',  DATE '2023-03-01', true),
  ('Bruno Petit',   DATE '2024-01-15', true),
  ('Chloé Bernard', DATE '2022-09-05', true),
  ('David Moreau',  DATE '2025-06-02', true),
  ('Emma Leroy',    DATE '2021-04-12', false);

WITH jours AS (
  -- i = 0 pour le jour le plus ancien, 29 pour aujourd'hui ; p = colis prévus (100 à 120)
  SELECT i, (CURRENT_DATE - 29 + i) AS d, 100 + (i % 5) * 5 AS p
  FROM generate_series(0, 29) AS i
),
l AS (SELECT id, nom FROM livreurs)
INSERT INTO tournees (livreur_id, date_tournee, colis_prevus, colis_livres, dnr, photos_conformes)
-- Alice : tout livré, 98 %+ de photos conformes ; hier, aucun colis prévu
SELECT l.id, d,
       CASE WHEN i = 28 THEN 0 ELSE p END,
       CASE WHEN i = 28 THEN 0 ELSE p END,
       0,
       CASE WHEN i = 28 THEN 0 ELSE p - 2 END
FROM jours, l WHERE l.nom = 'Alice Martin'
UNION ALL
-- Bruno : 4 colis non livrés par jour (~96 %)
SELECT l.id, d, p, p - 4, 0, p - 4
FROM jours, l WHERE l.nom = 'Bruno Petit'
UNION ALL
-- Chloé : tout livré, 10 photos non conformes par jour (~90 %)
SELECT l.id, d, p, p, 0, p - 10
FROM jours, l WHERE l.nom = 'Chloé Bernard'
UNION ALL
-- David : tout livré, un DNR sur deux journées
SELECT l.id, d, p, p, CASE WHEN i IN (5, 18) THEN 1 ELSE 0 END, p - 1
FROM jours, l WHERE l.nom = 'David Moreau'
UNION ALL
-- Emma : a travaillé les 10 premiers jours de la fenêtre avant de quitter l'entreprise
SELECT l.id, d, p, p, 0, p
FROM jours, l WHERE l.nom = 'Emma Leroy' AND i < 10;
