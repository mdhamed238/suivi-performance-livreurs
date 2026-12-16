package com.suivi.livreurs;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class SchemaTest {

    private static final LocalDate JOUR = LocalDate.of(2026, 11, 2);

    @Autowired
    JdbcClient jdbc;

    long livreurId;

    @BeforeEach
    void insertLivreur() {
        livreurId = jdbc.sql("INSERT INTO livreurs (nom, date_entree, actif) VALUES ('Test', DATE '2026-01-01', true) RETURNING id")
                .query(Long.class).single();
    }

    @AfterEach
    void clean() {
        jdbc.sql("TRUNCATE tournees, livreurs RESTART IDENTITY CASCADE").update();
    }

    private int insert(LocalDate date, int prevus, int livres, int dnr, int photos) {
        return jdbc.sql("""
                INSERT INTO tournees (livreur_id, date_tournee, colis_prevus, colis_livres, dnr, photos_conformes)
                VALUES (?, ?, ?, ?, ?, ?)""")
                .params(livreurId, date, prevus, livres, dnr, photos).update();
    }

    @Test
    void rejectsLivresAbovePrevus() {
        assertThatThrownBy(() -> insert(JOUR, 10, 11, 0, 0)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsDnrAboveLivres() {
        assertThatThrownBy(() -> insert(JOUR, 10, 5, 6, 0)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsPhotosAboveLivres() {
        assertThatThrownBy(() -> insert(JOUR, 10, 5, 0, 6)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsNegativeCount() {
        assertThatThrownBy(() -> insert(JOUR, -1, 0, 0, 0)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsSecondTourneeSameDay() {
        insert(JOUR, 10, 10, 0, 10);
        assertThatThrownBy(() -> insert(JOUR, 5, 5, 0, 5)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void acceptsValidRow() {
        insert(JOUR, 10, 10, 0, 10);
        assertThat(jdbc.sql("SELECT count(*) FROM tournees").query(Long.class).single()).isEqualTo(1);
    }
}
