package com.suivi.livreurs;

import static org.assertj.core.api.Assertions.assertThat;

import com.suivi.livreurs.common.ClockConfig;
import com.suivi.livreurs.dashboard.DashboardRepository;
import com.suivi.livreurs.dashboard.DashboardRow;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/** Les données de démonstration doivent montrer chaque cas sur les 30 derniers jours, quel que soit le jour. */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@Import(TestcontainersConfiguration.class)
class SeedDataTest {

    @Autowired
    DashboardRepository repository;

    LocalDate today;
    LocalDate from;
    List<DashboardRow> rows;

    @BeforeEach
    void load() {
        today = LocalDate.now(ClockConfig.ZONE);
        from = today.minusDays(29);
        rows = repository.findRows(from, today, null);
    }

    DashboardRow row(String nom) {
        return rows.stream().filter(r -> r.nom().equals(nom)).findFirst().orElseThrow();
    }

    @Test
    void aliceMeetsAllTargets() {
        DashboardRow r = row("Alice Martin");
        assertThat(r.sousObjectif()).isFalse();
        assertThat(r.joursTravailles()).isGreaterThanOrEqualTo(15);
    }

    @Test
    void brunoUnderDelivery() {
        DashboardRow r = row("Bruno Petit");
        assertThat(r.alerteLivraison()).isTrue();
        assertThat(r.alertePhotos()).isFalse();
        assertThat(r.alerteDnr()).isFalse();
    }

    @Test
    void chloeUnderPhotos() {
        DashboardRow r = row("Chloé Bernard");
        assertThat(r.alertePhotos()).isTrue();
        assertThat(r.alerteLivraison()).isFalse();
        assertThat(r.alerteDnr()).isFalse();
    }

    @Test
    void davidHasExactlyTwoDnr() {
        DashboardRow r = row("David Moreau");
        assertThat(r.nbDnr()).isEqualTo(2);
        assertThat(r.alerteDnr()).isTrue();
        assertThat(r.alerteLivraison()).isFalse();
        assertThat(r.alertePhotos()).isFalse();
    }

    @Test
    void emmaInactiveWithHistory() {
        DashboardRow r = row("Emma Leroy");
        assertThat(r.actif()).isFalse();
        assertThat(r.joursTravailles()).isPositive();
    }

    @Test
    void someDayGivesIndetermine() {
        long aliceId = row("Alice Martin").livreurId();
        boolean found = from.datesUntil(today.plusDays(1))
                .anyMatch(d -> repository.findRows(d, d, aliceId).get(0).tauxLivraison() == null
                        && repository.findRows(d, d, aliceId).get(0).joursTravailles() == 1);
        assertThat(found).isTrue();
    }
}
