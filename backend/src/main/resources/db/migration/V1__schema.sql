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
