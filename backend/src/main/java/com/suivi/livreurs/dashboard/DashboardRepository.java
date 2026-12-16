package com.suivi.livreurs.dashboard;

import com.suivi.livreurs.common.ObjectifsProperties;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class DashboardRepository {

    /*
     * Taux calculés sur les totaux de la période (somme / somme), bornes incluses.
     * Le filtre de période est dans la jointure pour conserver les livreurs actifs sans tournée.
     * NULLIF rend un taux indéterminé (NULL) quand le dénominateur est nul ; un taux NULL ne déclenche pas d'alerte.
     */
    private static final String SQL = """
            WITH agg AS (
              SELECT l.id, l.nom, l.actif,
                     COUNT(t.id)                        AS jours,
                     COALESCE(SUM(t.colis_prevus), 0)     AS prevus,
                     COALESCE(SUM(t.colis_livres), 0)     AS livres,
                     COALESCE(SUM(t.dnr), 0)              AS dnr,
                     COALESCE(SUM(t.photos_conformes), 0) AS photos,
                     SUM(t.colis_livres)::numeric     / NULLIF(SUM(t.colis_prevus), 0) AS taux_livraison,
                     SUM(t.photos_conformes)::numeric / NULLIF(SUM(t.colis_livres), 0) AS taux_photos
              FROM livreurs l
              LEFT JOIN tournees t ON t.livreur_id = l.id AND t.date_tournee BETWEEN :from AND :to
              WHERE CAST(:livreurId AS bigint) IS NULL OR l.id = CAST(:livreurId AS bigint)
              GROUP BY l.id
              HAVING COUNT(t.id) > 0 OR (l.actif AND l.date_entree <= :to)
            ), flagged AS (
              SELECT agg.*,
                     COALESCE(taux_livraison < :tauxLivraisonMin, false) AS alerte_livraison,
                     COALESCE(taux_photos < :tauxPhotosMin, false)       AS alerte_photos,
                     dnr >= :dnrSeuil                                    AS alerte_dnr
              FROM agg
            )
            SELECT flagged.*, (alerte_livraison OR alerte_photos OR alerte_dnr) AS sous_objectif
            FROM flagged
            ORDER BY sous_objectif DESC, nom
            """;

    /* Une ligne par jour de la période, y compris les jours sans tournée (taux NULL). */
    private static final String SQL_EVOLUTION = """
            SELECT j.jour,
                   COUNT(t.id)                          AS tournees,
                   COALESCE(SUM(t.colis_prevus), 0)     AS prevus,
                   COALESCE(SUM(t.colis_livres), 0)     AS livres,
                   COALESCE(SUM(t.dnr), 0)              AS dnr,
                   COALESCE(SUM(t.photos_conformes), 0) AS photos,
                   SUM(t.colis_livres)::numeric     / NULLIF(SUM(t.colis_prevus), 0) AS taux_livraison,
                   SUM(t.photos_conformes)::numeric / NULLIF(SUM(t.colis_livres), 0) AS taux_photos
            FROM (SELECT CAST(g AS date) AS jour
                  FROM generate_series(CAST(:from AS date), CAST(:to AS date), INTERVAL '1 day') AS g) AS j
            LEFT JOIN tournees t ON t.date_tournee = j.jour
                 AND (CAST(:livreurId AS bigint) IS NULL OR t.livreur_id = CAST(:livreurId AS bigint))
            GROUP BY j.jour
            ORDER BY j.jour
            """;

    private final JdbcClient jdbc;
    private final ObjectifsProperties objectifs;

    public DashboardRepository(JdbcClient jdbc, ObjectifsProperties objectifs) {
        this.jdbc = jdbc;
        this.objectifs = objectifs;
    }

    public List<DashboardRow> findRows(LocalDate from, LocalDate to, Long livreurId) {
        return jdbc.sql(SQL)
                .param("from", from)
                .param("to", to)
                .param("livreurId", livreurId)
                .param("tauxLivraisonMin", objectifs.tauxLivraisonMin())
                .param("tauxPhotosMin", objectifs.tauxPhotosMin())
                .param("dnrSeuil", objectifs.dnrSeuil())
                .query((rs, i) -> new DashboardRow(
                        rs.getLong("id"), rs.getString("nom"), rs.getBoolean("actif"), rs.getLong("jours"),
                        rs.getLong("prevus"), rs.getLong("livres"), rs.getBigDecimal("taux_livraison"),
                        rs.getLong("dnr"), rs.getLong("photos"), rs.getBigDecimal("taux_photos"),
                        rs.getBoolean("alerte_livraison"), rs.getBoolean("alerte_photos"),
                        rs.getBoolean("alerte_dnr"), rs.getBoolean("sous_objectif")))
                .list();
    }

    public List<EvolutionJour> findEvolution(LocalDate from, LocalDate to, Long livreurId) {
        return jdbc.sql(SQL_EVOLUTION)
                .param("from", from)
                .param("to", to)
                .param("livreurId", livreurId)
                .query((rs, i) -> new EvolutionJour(
                        rs.getObject("jour", LocalDate.class), rs.getLong("tournees"),
                        rs.getLong("prevus"), rs.getLong("livres"), rs.getBigDecimal("taux_livraison"),
                        rs.getLong("dnr"), rs.getLong("photos"), rs.getBigDecimal("taux_photos")))
                .list();
    }
}
