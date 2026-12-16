package com.suivi.livreurs.dashboard;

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
class DashboardApiTest {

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
        data.livreur("Zoe");
    }

    @AfterEach
    void tearDown() {
        data.clear();
    }

    @Test
    void dashboardReturnsRows() throws Exception {
        mvc.perform(get("/api/dashboard").param("from", "2026-11-01").param("to", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom").value("Alice"))
                .andExpect(jsonPath("$[0].tauxLivraison").value(0.96))
                .andExpect(jsonPath("$[0].sousObjectif").value(true))
                .andExpect(jsonPath("$[1].nom").value("Zoe"))
                .andExpect(jsonPath("$[1].tauxLivraison").value(nullValue()));
    }

    @Test
    void dashboardRequiresFromAndTo() throws Exception {
        mvc.perform(get("/api/dashboard").param("from", "2026-11-01")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/dashboard").param("to", "2026-11-30")).andExpect(status().isBadRequest());
    }

    @Test
    void dashboardWithReversedPeriodReturns400() throws Exception {
        mvc.perform(get("/api/dashboard").param("from", "2026-11-30").param("to", "2026-11-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.from").exists());
    }

    @Test
    void dashboardWithMalformedDateReturns400() throws Exception {
        mvc.perform(get("/api/dashboard").param("from", "2026-13-45").param("to", "2026-11-30"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.from").value("Date invalide (format attendu : AAAA-MM-JJ)"));
    }

    @Test
    void dashboardMissingDateNamesTheField() throws Exception {
        mvc.perform(get("/api/dashboard").param("from", "2026-11-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.to").value("Champ obligatoire"));
    }

    @Test
    void dashboardWithUnknownLivreurIsEmpty() throws Exception {
        mvc.perform(get("/api/dashboard").param("from", "2026-11-01").param("to", "2026-11-30").param("livreurId", "999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void evolutionReturnsOneRowPerDay() throws Exception {
        mvc.perform(get("/api/dashboard/evolution").param("from", "2026-11-01").param("to", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(30)))
                .andExpect(jsonPath("$[4].date").value("2026-11-05"))
                .andExpect(jsonPath("$[4].tauxLivraison").value(0.96))
                .andExpect(jsonPath("$[0].tauxLivraison").value(nullValue()));
    }

    @Test
    void evolutionValidatesPeriod() throws Exception {
        mvc.perform(get("/api/dashboard/evolution").param("from", "2026-11-30").param("to", "2026-11-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.from").exists());
        mvc.perform(get("/api/dashboard/evolution").param("from", "2026-11-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.to").value("Champ obligatoire"));
    }

    @Test
    void objectifsAreExposed() throws Exception {
        mvc.perform(get("/api/dashboard/objectifs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tauxLivraisonMin").value(0.98))
                .andExpect(jsonPath("$.tauxPhotosMin").value(0.95))
                .andExpect(jsonPath("$.dnrSeuil").value(2));
    }

    @Test
    void evolutionPeriodIsCapped() throws Exception {
        mvc.perform(get("/api/dashboard/evolution").param("from", "2025-01-01").param("to", "2026-01-01"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/dashboard/evolution").param("from", "2025-01-01").param("to", "2026-01-02"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.from").value("Période limitée à 366 jours pour l'évolution"));
    }
}
