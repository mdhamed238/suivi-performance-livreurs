package com.suivi.livreurs.stats;

import com.suivi.livreurs.livreur.LivreurDto;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Les trois requêtes d'analyse, sur une période [from, to] bornes incluses. */
@Repository
public class StatsRepository {

    /* 1. Taux de livraison de chaque livreur ayant travaillé sur la période. */
    private static final String SQL_TAUX = """
            SELECT l.id, l.nom,
                   COUNT(*)            AS tournees,
                   SUM(t.colis_prevus) AS prevus,
                   SUM(t.colis_livres) AS livres,
                   ROUND(SUM(t.colis_livres)::numeric / NULLIF(SUM(t.colis_prevus), 0), 6) AS taux
            FROM livreurs l
            JOIN tournees t ON t.livreur_id = l.id
            WHERE t.date_tournee BETWEEN :from AND :to
            GROUP BY l.id, l.nom
            ORDER BY l.nom
            """;

    /* 2. Livreurs ayant cumulé au moins :min DNR sur la période. */
    private static final String SQL_DNR = """
            SELECT l.id, l.nom, COUNT(*) AS tournees, SUM(t.dnr) AS dnr
            FROM livreurs l
            JOIN tournees t ON t.livreur_id = l.id
            WHERE t.date_tournee BETWEEN :from AND :to
            GROUP BY l.id, l.nom
            HAVING SUM(t.dnr) >= :min
            ORDER BY dnr DESC, l.nom
            """;

    /* 3. Livreurs actifs sans aucune tournée sur la période. */
    private static final String SQL_SANS_TOURNEE = """
            SELECT l.id, l.nom, l.date_entree, l.actif
            FROM livreurs l
            WHERE l.actif
              AND NOT EXISTS (SELECT 1 FROM tournees t
                              WHERE t.livreur_id = l.id
                                AND t.date_tournee BETWEEN :from AND :to)
            ORDER BY l.nom
            """;

    private final JdbcClient jdbc;

    public StatsRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<TauxLivreur> tauxLivraison(LocalDate from, LocalDate to) {
        return jdbc.sql(SQL_TAUX).param("from", from).param("to", to)
                .query((rs, i) -> new TauxLivreur(rs.getLong("id"), rs.getString("nom"), rs.getLong("tournees"),
                        rs.getLong("prevus"), rs.getLong("livres"), rs.getBigDecimal("taux")))
                .list();
    }

    public List<CumulDnr> cumulDnr(LocalDate from, LocalDate to, int min) {
        return jdbc.sql(SQL_DNR).param("from", from).param("to", to).param("min", min)
                .query((rs, i) -> new CumulDnr(rs.getLong("id"), rs.getString("nom"), rs.getLong("tournees"),
                        rs.getLong("dnr")))
                .list();
    }

    public List<LivreurDto> actifsSansTournee(LocalDate from, LocalDate to) {
        return jdbc.sql(SQL_SANS_TOURNEE).param("from", from).param("to", to)
                .query((rs, i) -> new LivreurDto(rs.getLong("id"), rs.getString("nom"),
                        rs.getObject("date_entree", LocalDate.class), rs.getBoolean("actif")))
                .list();
    }
}
