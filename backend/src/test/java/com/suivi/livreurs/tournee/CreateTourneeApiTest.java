package com.suivi.livreurs.tournee;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.suivi.livreurs.TestData;
import com.suivi.livreurs.TestcontainersConfiguration;
import com.suivi.livreurs.common.ClockConfig;
import java.time.Clock;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, CreateTourneeApiTest.FixedClock.class})
class CreateTourneeApiTest {

    @TestConfiguration(proxyBeanMethods = false)
    static class FixedClock {
        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(LocalDate.of(2026, 12, 16).atStartOfDay(ClockConfig.ZONE).plusHours(12).toInstant(), ClockConfig.ZONE);
        }
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcClient jdbc;

    TestData data;
    long actif;
    long inactif;

    @BeforeEach
    void setUp() {
        data = new TestData(jdbc);
        actif = data.livreur("Alice", LocalDate.of(2026, 1, 1), true);
        inactif = data.livreur("Ines", LocalDate.of(2026, 1, 1), false);
    }

    @AfterEach
    void tearDown() {
        data.clear();
    }

    private ResultActions postJson(String json) throws Exception {
        return mvc.perform(post("/api/tournees").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions postTournee(long livreurId, String date, Object prevus, Object livres, Object dnr, Object photos) throws Exception {
        return postJson("""
                {"livreurId": %d, "dateTournee": "%s", "colisPrevus": %s, "colisLivres": %s, "dnr": %s, "photosConformes": %s}
                """.formatted(livreurId, date, prevus, livres, dnr, photos));
    }

    @Test
    void createsValidTournee() throws Exception {
        postTournee(actif, "2026-12-15", 100, 98, 1, 95)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.livreurNom").value("Alice"))
                .andExpect(jsonPath("$.tauxLivraison").value(0.98));
    }

    @Test
    void rejectsLivresAbovePrevus() throws Exception {
        postTournee(actif, "2026-12-15", 10, 11, 0, 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.colisLivres").value("Ne peut pas dépasser les colis prévus"));
    }

    @Test
    void rejectsDnrAboveLivres() throws Exception {
        postTournee(actif, "2026-12-15", 10, 5, 6, 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.dnr").value("Ne peut pas dépasser les colis livrés"));
    }

    @Test
    void rejectsPhotosAboveLivres() throws Exception {
        postTournee(actif, "2026-12-15", 10, 5, 0, 6)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.photosConformes").value("Ne peut pas dépasser les colis livrés"));
    }

    @Test
    void rejectsNegative() throws Exception {
        postTournee(actif, "2026-12-15", -1, 0, 0, 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.colisPrevus").value("Doit être positif ou nul"));
    }

    @Test
    void postWithNullCountReturns400() throws Exception {
        postJson("""
                {"livreurId": %d, "dateTournee": "2026-12-15", "colisLivres": 0, "dnr": 0, "photosConformes": 0}
                """.formatted(actif))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.colisPrevus").value("Champ obligatoire"));
    }

    @Test
    void postWithMalformedBodyReturns400() throws Exception {
        postTournee(actif, "2026-12-15", "\"abc\"", 0, 0, 0).andExpect(status().isBadRequest());
        postTournee(actif, "2026-12-15", 2.5, 0, 0, 0).andExpect(status().isBadRequest());
        postJson("{not json").andExpect(status().isBadRequest());
        postTournee(actif, "2026-13-45", 1, 1, 0, 1).andExpect(status().isBadRequest());
    }

    @Test
    void malformedValuesGiveFrenchFieldErrors() throws Exception {
        postTournee(actif, "2026-12-15", "\"abc\"", 0, 0, 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.colisPrevus").value("Valeur invalide"));
        postTournee(actif, "2026-12-15", 2.5, 0, 0, 0)
                .andExpect(jsonPath("$.errors.colisPrevus").value("Valeur invalide"));
        postTournee(actif, "2026-13-45", 1, 1, 0, 1)
                .andExpect(jsonPath("$.errors.dateTournee").value("Valeur invalide"));
    }

    @Test
    void brokenJsonGivesFrenchDetail() throws Exception {
        postJson("{not json")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Corps de requête illisible"));
    }

    @Test
    void rejectsUnknownLivreur() throws Exception {
        postTournee(999, "2026-12-15", 1, 1, 0, 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.livreurId").value("Livreur inconnu"));
    }

    @Test
    void rejectsInactiveLivreur() throws Exception {
        postTournee(inactif, "2026-12-15", 1, 1, 0, 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.livreurId").value("Livreur inactif"));
    }

    @Test
    void rejectsFutureDate() throws Exception {
        postTournee(actif, "2026-12-17", 1, 1, 0, 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.dateTournee").value("La date ne peut pas être dans le futur"));
    }

    @Test
    void acceptsToday() throws Exception {
        postTournee(actif, "2026-12-16", 1, 1, 0, 1).andExpect(status().isCreated());
    }

    @Test
    void rejectsDateBeforeEntree() throws Exception {
        postTournee(actif, "2025-12-31", 1, 1, 0, 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.dateTournee").value("Date antérieure à l'entrée du livreur"));
    }

    @Test
    void rejectsDuplicateWith409() throws Exception {
        postTournee(actif, "2026-12-15", 1, 1, 0, 1).andExpect(status().isCreated());
        postTournee(actif, "2026-12-15", 2, 2, 0, 2)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Une tournée existe déjà pour ce livreur à cette date"));
    }
}
