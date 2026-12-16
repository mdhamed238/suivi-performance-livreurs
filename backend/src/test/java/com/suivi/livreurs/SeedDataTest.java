package com.suivi.livreurs;

import static org.assertj.core.api.Assertions.assertThat;

import com.suivi.livreurs.common.ClockConfig;
import com.suivi.livreurs.dashboard.DashboardRepository;
import com.suivi.livreurs.dashboard.DashboardRow;
import java.math.BigDecimal;
import com.suivi.livreurs.stats.CumulDnr;
import com.suivi.livreurs.stats.StatsRepository;
import com.suivi.livreurs.stats.TauxLivreur;
import com.suivi.livreurs.livreur.LivreurDto;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Les données de démonstration couvrent 90 jours et doivent montrer chaque cas,
 * quel que soit le jour de lancement (dates relatives à aujourd'hui).
 */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@Import(TestcontainersConfiguration.class)
class SeedDataTest {

    @Autowired
    DashboardRepository repository;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    StatsRepository stats;

    LocalDate today;
    LocalDate from30;
    LocalDate from90;
    List<DashboardRow> rows30;
    List<DashboardRow> rows90;

    @BeforeEach
    void load() {
        today = LocalDate.now(ClockConfig.ZONE);
        from30 = today.minusDays(29);
        from90 = today.minusDays(89);
        rows30 = repository.findRows(from30, today, null);
        rows90 = repository.findRows(from90, today, null);
    }

    static Optional<DashboardRow> find(List<DashboardRow> rows, String nom) {
        return rows.stream().filter(r -> r.nom().equals(nom)).findFirst();
    }

    DashboardRow row(String nom) {
        return find(rows30, nom).orElseThrow();
    }

    DashboardRow row90(String nom) {
        return find(rows90, nom).orElseThrow();
    }

    // --- Volume ---

    @Test
    void atLeastTenLivreursEachWithTournees() {
        long livreurs = jdbc.sql("SELECT count(*) FROM livreurs").query(Long.class).single();
        assertThat(livreurs).isGreaterThanOrEqualTo(10);
        assertThat(rows90).hasSize((int) livreurs);
        assertThat(rows90).allSatisfy(r -> assertThat(r.joursTravailles()).isPositive());
    }

    @Test
    void historyCoversNinetyDays() {
        LocalDate oldest = jdbc.sql("SELECT min(date_tournee) FROM tournees").query(LocalDate.class).single();
        LocalDate newest = jdbc.sql("SELECT max(date_tournee) FROM tournees").query(LocalDate.class).single();
        assertThat(oldest).isEqualTo(from90);
        assertThat(newest).isEqualTo(today);
    }

    // --- Cas visibles sur la période par défaut (30 derniers jours) ---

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
    void brunoIsFineOverNinetyDays() {
        assertThat(row90("Bruno Petit").alerteLivraison()).isFalse();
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
    void faridAtExactly98IsNotFlagged() {
        DashboardRow r = row("Farid Benali");
        assertThat(r.tauxLivraison()).isEqualByComparingTo(new BigDecimal("0.98"));
        assertThat(r.sousObjectif()).isFalse();
    }

    @Test
    void gaelleAtExactly95PhotosIsNotFlagged() {
        DashboardRow r = row("Gaëlle Robert");
        assertThat(r.tauxPhotos()).isEqualByComparingTo(new BigDecimal("0.95"));
        assertThat(r.sousObjectif()).isFalse();
    }

    @Test
    void hugoIsARecentHire() {
        DashboardRow r = row("Hugo Lambert");
        assertThat(r.joursTravailles()).isBetween(1L, 13L);
        assertThat(r.sousObjectif()).isFalse();
    }

    @Test
    void inesMissesAllThreeTargets() {
        DashboardRow r = row("Inès Garcia");
        assertThat(r.alerteLivraison()).isTrue();
        assertThat(r.alertePhotos()).isTrue();
        assertThat(r.alerteDnr()).isTrue();
    }

    @Test
    void julienPartTimeWithOneDnrIsNotFlagged() {
        DashboardRow r = row("Julien Faure");
        assertThat(r.nbDnr()).isEqualTo(1);
        assertThat(r.sousObjectif()).isFalse();
        assertThat(r.joursTravailles()).isBetween(10L, 15L);
    }

    @Test
    void karimActiveButAbsentShowsIndetermine() {
        DashboardRow r = row("Karim Haddad");
        assertThat(r.actif()).isTrue();
        assertThat(r.joursTravailles()).isZero();
        assertThat(r.tauxLivraison()).isNull();
        assertThat(r.sousObjectif()).isFalse();
    }

    @Test
    void leaLeftLongAgoOnlyInLongPeriod() {
        assertThat(find(rows30, "Léa Rousseau")).isEmpty();
        assertThat(row90("Léa Rousseau").actif()).isFalse();
    }

    @Test
    void someDayGivesIndetermine() {
        long aliceId = row("Alice Martin").livreurId();
        boolean found = from30.datesUntil(today.plusDays(1))
                .map(d -> repository.findRows(d, d, aliceId).get(0))
                .anyMatch(r -> r.joursTravailles() == 1 && r.tauxLivraison() == null);
        assertThat(found).isTrue();
    }

    // --- Statistiques : le mois précédent (période par défaut) doit donner des résultats variés ---

    LocalDate debutMoisPrecedent() {
        return today.withDayOfMonth(1).minusMonths(1);
    }

    LocalDate finMoisPrecedent() {
        return today.withDayOfMonth(1).minusDays(1);
    }

    @Test
    void previousMonthHasSeveralDriversUnderTheDeliveryTarget() {
        List<TauxLivreur> taux = stats.tauxLivraison(debutMoisPrecedent(), finMoisPrecedent());
        assertThat(taux).filteredOn(t -> t.tauxLivraison() != null
                        && t.tauxLivraison().compareTo(new BigDecimal("0.98")) < 0)
                .extracting(TauxLivreur::nom)
                .hasSizeGreaterThanOrEqualTo(3)
                .contains("Inès Garcia", "Thomas Roux");
    }

    @Test
    void previousMonthHasSeveralDriversWithThreeDnr() {
        assertThat(stats.cumulDnr(debutMoisPrecedent(), finMoisPrecedent(), 3)).extracting(CumulDnr::nom)
                .contains("Inès Garcia", "Thomas Roux");
    }

    @Test
    void previousMonthHasAnActiveDriverOnLongLeave() {
        List<LivreurDto> absents = stats.actifsSansTournee(debutMoisPrecedent(), finMoisPrecedent());
        assertThat(absents).extracting(LivreurDto::nom).contains("Nadia Lefebvre");
        assertThat(absents).filteredOn(l -> l.nom().equals("Nadia Lefebvre"))
                .allSatisfy(l -> assertThat(l.dateEntree()).isBefore(debutMoisPrecedent()));
    }

    @Test
    void anyMonthOfTheSeedHasDriversWithThreeDnr() {
        for (int debut = 0; debut + 28 <= 90; debut++) {
            LocalDate from = from90.plusDays(debut);
            assertThat(stats.cumulDnr(from, from.plusDays(27), 3)).as("fenêtre de 28 jours depuis %s", from)
                    .extracting(CumulDnr::nom).contains("Inès Garcia", "Thomas Roux");
        }
    }

    @Test
    void nadiaWorkedBeforeHerLeave() {
        assertThat(row90("Nadia Lefebvre").joursTravailles()).isPositive();
        assertThat(row("Nadia Lefebvre").joursTravailles()).isZero();
    }

    @Test
    void activeDriversWithoutTourneeOverTheFirstWeekOfTheMonth() {
        LocalDate debut = today.withDayOfMonth(1);
        assertThat(stats.actifsSansTournee(debut, debut.plusDays(6))).extracting(LivreurDto::nom)
                .contains("Karim Haddad", "Nadia Lefebvre")
                .doesNotContain("Alice Martin", "Emma Leroy");
    }
}
