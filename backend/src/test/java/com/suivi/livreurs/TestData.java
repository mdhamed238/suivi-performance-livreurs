package com.suivi.livreurs;

import java.time.LocalDate;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Insertion directe de données de test, sans passer par l'API. */
public final class TestData {

    private final JdbcClient jdbc;

    public TestData(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public long livreur(String nom, LocalDate dateEntree, boolean actif) {
        return jdbc.sql("INSERT INTO livreurs (nom, date_entree, actif) VALUES (?, ?, ?) RETURNING id")
                .params(nom, dateEntree, actif).query(Long.class).single();
    }

    public long livreur(String nom) {
        return livreur(nom, LocalDate.of(2020, 1, 1), true);
    }

    public void tournee(long livreurId, LocalDate date, int prevus, int livres, int dnr, int photos) {
        jdbc.sql("""
                INSERT INTO tournees (livreur_id, date_tournee, colis_prevus, colis_livres, dnr, photos_conformes)
                VALUES (?, ?, ?, ?, ?, ?)""")
                .params(livreurId, date, prevus, livres, dnr, photos).update();
    }

    public void clear() {
        jdbc.sql("TRUNCATE tournees, livreurs RESTART IDENTITY CASCADE").update();
    }
}
