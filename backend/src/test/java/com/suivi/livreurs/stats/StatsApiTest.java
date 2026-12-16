package com.suivi.livreurs.stats;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.suivi.livreurs.TestData;
import com.suivi.livreurs.TestcontainersConfiguration;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class StatsApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcClient jdbc;

    TestData data;

    @BeforeEach
    void setUp() {
        data = new TestData(jdbc);
        long alice = data.livreur("Alice");
        data.tournee(alice, LocalDate.of(2026, 11, 5), 100, 96, 2, 96);
        data.tournee(alice, LocalDate.of(2026, 11, 20), 50, 50, 1, 50);
        data.tournee(alice, LocalDate.of(2026, 12, 2), 50, 50, 0, 50);

        long bruno = data.livreur("Bruno");
        data.tournee(bruno, LocalDate.of(2026, 11, 10), 0, 0, 0, 0);

        long chloe = data.livreur("Chloé");
        data.tournee(chloe, LocalDate.of(2026, 10, 31), 100, 90, 5, 90);
        data.tournee(chloe, LocalDate.of(2026, 11, 30), 10, 10, 2, 10);
        data.tournee(chloe, LocalDate.of(2026, 12, 7), 10, 10, 0, 10);

        data.livreur("Zoé");
        data.livreur("Emma", LocalDate.of(2020, 1, 1), false);
    }

    @AfterEach
    void tearDown() {
        data.clear();
    }

    @Test
    void tauxLivraisonParLivreurSurLaPeriode() throws Exception {
        mvc.perform(get("/api/stats/taux-livraison").param("from", "2026-11-01").param("to", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].nom").value("Alice"))
                .andExpect(jsonPath("$[0].colisPrevus").value(150))
                .andExpect(jsonPath("$[0].colisLivres").value(146))
                .andExpect(jsonPath("$[0].tauxLivraison").value(0.973333))
                .andExpect(jsonPath("$[1].nom").value("Bruno"))
                .andExpect(jsonPath("$[1].tauxLivraison").value(nullValue()))
                .andExpect(jsonPath("$[2].nom").value("Chloé"))
                .andExpect(jsonPath("$[2].colisPrevus").value(10))
                .andExpect(jsonPath("$[2].tauxLivraison").value(1.0));
    }

    @Test
    void livreursAvecAuMoinsTroisDnrParDefaut() throws Exception {
        mvc.perform(get("/api/stats/dnr").param("from", "2026-11-01").param("to", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nom").value("Alice"))
                .andExpect(jsonPath("$[0].nbDnr").value(3))
                .andExpect(jsonPath("$[0].tournees").value(2));
    }

    @Test
    void seuilDnrParametrableEtTriParDnrDecroissant() throws Exception {
        mvc.perform(get("/api/stats/dnr").param("from", "2026-11-01").param("to", "2026-11-30").param("min", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom").value("Alice"))
                .andExpect(jsonPath("$[1].nom").value("Chloé"))
                .andExpect(jsonPath("$[1].nbDnr").value(2));
    }

    @Test
    void livreursActifsSansTourneeSurLaPeriode() throws Exception {
        mvc.perform(get("/api/stats/sans-tournee").param("from", "2026-12-01").param("to", "2026-12-07"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom").value("Bruno"))
                .andExpect(jsonPath("$[0].actif").value(true))
                .andExpect(jsonPath("$[1].nom").value("Zoé"));
    }

    @Test
    void periodeInverseeRefusee() throws Exception {
        for (String url : new String[] {"/api/stats/taux-livraison", "/api/stats/dnr", "/api/stats/sans-tournee"}) {
            mvc.perform(get(url).param("from", "2026-11-30").param("to", "2026-11-01"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.from").exists());
        }
    }

    @Test
    void seuilDnrInvalideRefuse() throws Exception {
        mvc.perform(get("/api/stats/dnr").param("from", "2026-11-01").param("to", "2026-11-30").param("min", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.min").value("Le seuil doit être supérieur ou égal à 1"));
    }
}
