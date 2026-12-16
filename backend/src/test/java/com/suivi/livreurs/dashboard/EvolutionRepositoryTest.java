package com.suivi.livreurs.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import com.suivi.livreurs.TestData;
import com.suivi.livreurs.TestcontainersConfiguration;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class EvolutionRepositoryTest {

    @Autowired
    DashboardRepository repository;

    @Autowired
    JdbcClient jdbc;

    TestData data;
    long alice;
    long bruno;

    static LocalDate nov(int day) {
        return LocalDate.of(2026, 11, day);
    }

    @BeforeEach
    void setUp() {
        data = new TestData(jdbc);
        alice = data.livreur("Alice");
        bruno = data.livreur("Bruno");
        data.tournee(alice, nov(1), 100, 100, 0, 100);
        data.tournee(bruno, nov(1), 10, 0, 0, 0);
        data.tournee(alice, nov(3), 50, 49, 1, 40);
        data.tournee(alice, nov(5), 0, 0, 0, 0);
    }

    @AfterEach
    void tearDown() {
        data.clear();
    }

    @Test
    void oneRowPerDayIncludingDaysWithoutTournee() {
        List<EvolutionJour> jours = repository.findEvolution(nov(1), nov(5), null);
        assertThat(jours).extracting(EvolutionJour::date)
                .containsExactly(nov(1), nov(2), nov(3), nov(4), nov(5));
        EvolutionJour vide = jours.get(1);
        assertThat(vide.tournees()).isZero();
        assertThat(vide.tauxLivraison()).isNull();
        assertThat(vide.tauxPhotos()).isNull();
    }

    @Test
    void dayRatesAreSumOverSumAcrossDrivers() {
        EvolutionJour premier = repository.findEvolution(nov(1), nov(1), null).get(0);
        assertThat(premier.tournees()).isEqualTo(2);
        assertThat(premier.colisPrevus()).isEqualTo(110);
        assertThat(premier.colisLivres()).isEqualTo(100);
        assertThat(premier.tauxLivraison()).isEqualByComparingTo(new BigDecimal("100").divide(new BigDecimal("110"), 20, java.math.RoundingMode.HALF_UP));
        assertThat(premier.tauxPhotos()).isEqualByComparingTo("1");
    }

    @Test
    void zeroPrevusDayHasNullRates() {
        EvolutionJour jour = repository.findEvolution(nov(5), nov(5), null).get(0);
        assertThat(jour.tournees()).isEqualTo(1);
        assertThat(jour.tauxLivraison()).isNull();
    }

    @Test
    void filtersByLivreur() {
        EvolutionJour premier = repository.findEvolution(nov(1), nov(3), bruno).get(0);
        assertThat(premier.tournees()).isEqualTo(1);
        assertThat(premier.tauxLivraison()).isEqualByComparingTo("0");
        assertThat(repository.findEvolution(nov(1), nov(3), bruno).get(2).tournees()).isZero();
    }

    @Test
    void countsDnr() {
        assertThat(repository.findEvolution(nov(3), nov(3), null).get(0).nbDnr()).isEqualTo(1);
    }
}
