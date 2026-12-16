package com.suivi.livreurs.tournee;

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
class TourneeReadApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcClient jdbc;

    TestData data;
    long alice;

    @BeforeEach
    void setUp() {
        data = new TestData(jdbc);
        alice = data.livreur("Alice");
        long bruno = data.livreur("Bruno", LocalDate.of(2020, 1, 1), false);
        data.tournee(alice, LocalDate.of(2026, 11, 1), 0, 0, 0, 0);
        data.tournee(alice, LocalDate.of(2026, 11, 15), 100, 96, 0, 90);
        data.tournee(alice, LocalDate.of(2026, 11, 30), 10, 10, 0, 10);
        data.tournee(bruno, LocalDate.of(2026, 11, 15), 20, 20, 0, 20);
    }

    @AfterEach
    void tearDown() {
        data.clear();
    }

    @Test
    void listLivreursFiltersByActif() throws Exception {
        mvc.perform(get("/api/livreurs").param("actif", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nom").value("Alice"));
        mvc.perform(get("/api/livreurs"))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[1].nom").value("Bruno"))
                .andExpect(jsonPath("$[1].actif").value(false));
    }

    @Test
    void listAllSortedByDateDescThenName() throws Exception {
        mvc.perform(get("/api/tournees"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].dateTournee").value("2026-11-30"))
                .andExpect(jsonPath("$[1].livreurNom").value("Alice"))
                .andExpect(jsonPath("$[2].livreurNom").value("Bruno"))
                .andExpect(jsonPath("$[3].dateTournee").value("2026-11-01"));
    }

    @Test
    void listFiltersByLivreur() throws Exception {
        mvc.perform(get("/api/tournees").param("livreurId", String.valueOf(alice)))
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void listPeriodIsInclusive() throws Exception {
        mvc.perform(get("/api/tournees").param("from", "2026-11-01").param("to", "2026-11-30"))
                .andExpect(jsonPath("$", hasSize(4)));
        mvc.perform(get("/api/tournees").param("from", "2026-11-02").param("to", "2026-11-29"))
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void listWithOnlyFromFilters() throws Exception {
        mvc.perform(get("/api/tournees").param("from", "2026-11-15"))
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void listWithOnlyToFilters() throws Exception {
        mvc.perform(get("/api/tournees").param("to", "2026-11-15"))
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void listWithReversedPeriodReturns400() throws Exception {
        mvc.perform(get("/api/tournees").param("from", "2026-11-30").param("to", "2026-11-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.from").exists());
    }

    @Test
    void listWithUnknownLivreurIsEmpty() throws Exception {
        mvc.perform(get("/api/tournees").param("livreurId", "999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void listRowCarriesRatesAndNullWhenZero() throws Exception {
        mvc.perform(get("/api/tournees").param("livreurId", String.valueOf(alice)))
                .andExpect(jsonPath("$[1].tauxLivraison").value(0.96))
                .andExpect(jsonPath("$[1].tauxPhotos").value(0.9375))
                .andExpect(jsonPath("$[2].tauxLivraison").value(nullValue()))
                .andExpect(jsonPath("$[2].tauxPhotos").value(nullValue()));
    }

    @Test
    void listWithMalformedDateReturns400() throws Exception {
        mvc.perform(get("/api/tournees").param("from", "2026-13-45"))
                .andExpect(status().isBadRequest());
    }
}
