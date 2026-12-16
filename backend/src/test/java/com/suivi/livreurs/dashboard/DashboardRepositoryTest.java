package com.suivi.livreurs.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.suivi.livreurs.TestData;
import com.suivi.livreurs.TestcontainersConfiguration;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class DashboardRepositoryTest {

    static final LocalDate FROM = LocalDate.of(2026, 11, 1);
    static final LocalDate TO = LocalDate.of(2026, 11, 30);

    @Autowired
    DashboardRepository repository;

    @Autowired
    JdbcClient jdbc;

    TestData data;

    @BeforeEach
    void setUp() {
        data = new TestData(jdbc);
    }

    @AfterEach
    void tearDown() {
        data.clear();
    }

    static LocalDate nov(int day) {
        return LocalDate.of(2026, 11, day);
    }

    List<DashboardRow> rows() {
        return repository.findRows(FROM, TO, null);
    }

    Optional<DashboardRow> find(String nom) {
        return rows().stream().filter(r -> r.nom().equals(nom)).findFirst();
    }

    DashboardRow row(String nom) {
        return find(nom).orElseThrow();
    }

    @Test
    void ratesAreSumOverSumNotAverage() {
        long id = data.livreur("Alice");
        data.tournee(id, nov(5), 100, 100, 0, 100);
        data.tournee(id, nov(6), 10, 0, 0, 0);
        DashboardRow r = row("Alice");
        assertThat(r.tauxLivraison()).isCloseTo(new BigDecimal("0.909091"), within(new BigDecimal("0.000001")));
        assertThat(r.colisPrevus()).isEqualTo(110);
        assertThat(r.colisLivres()).isEqualTo(100);
        assertThat(r.tauxPhotos()).isEqualByComparingTo("1");
        assertThat(r.alerteLivraison()).isTrue();
    }

    @Test
    void boundsAreInclusive() {
        long id = data.livreur("Alice");
        data.tournee(id, LocalDate.of(2026, 10, 31), 10, 10, 0, 10);
        data.tournee(id, nov(1), 10, 10, 0, 10);
        data.tournee(id, nov(30), 10, 10, 0, 10);
        data.tournee(id, LocalDate.of(2026, 12, 1), 10, 10, 0, 10);
        assertThat(row("Alice").joursTravailles()).isEqualTo(2);
    }

    @Test
    void zeroPrevusGivesNullRateAndNoFlag() {
        long id = data.livreur("Alice");
        data.tournee(id, nov(5), 0, 0, 0, 0);
        DashboardRow r = row("Alice");
        assertThat(r.joursTravailles()).isEqualTo(1);
        assertThat(r.tauxLivraison()).isNull();
        assertThat(r.tauxPhotos()).isNull();
        assertThat(r.alerteLivraison()).isFalse();
        assertThat(r.alertePhotos()).isFalse();
        assertThat(r.sousObjectif()).isFalse();
    }

    @Test
    void exactly98IsNotFlagged() {
        data.tournee(data.livreur("Alice"), nov(5), 100, 98, 0, 98);
        assertThat(row("Alice").alerteLivraison()).isFalse();
    }

    @Test
    void below98IsFlagged() {
        data.tournee(data.livreur("Alice"), nov(5), 1000, 979, 0, 979);
        assertThat(row("Alice").alerteLivraison()).isTrue();
    }

    @Test
    void exactly95PhotosIsNotFlagged() {
        data.tournee(data.livreur("Alice"), nov(5), 100, 100, 0, 95);
        data.tournee(data.livreur("Bruno"), nov(5), 100, 100, 0, 94);
        assertThat(row("Alice").alertePhotos()).isFalse();
        assertThat(row("Bruno").alertePhotos()).isTrue();
    }

    @Test
    void twoDnrIsFlaggedOneIsNot() {
        long alice = data.livreur("Alice");
        data.tournee(alice, nov(5), 100, 100, 1, 100);
        data.tournee(alice, nov(6), 100, 100, 1, 100);
        data.tournee(data.livreur("Bruno"), nov(5), 100, 100, 1, 100);
        assertThat(row("Alice").nbDnr()).isEqualTo(2);
        assertThat(row("Alice").alerteDnr()).isTrue();
        assertThat(row("Bruno").alerteDnr()).isFalse();
    }

    @Test
    void sousObjectifIsAnyAlert() {
        long alice = data.livreur("Alice");
        data.tournee(alice, nov(5), 100, 100, 1, 100);
        data.tournee(alice, nov(6), 100, 100, 1, 100);
        DashboardRow r = row("Alice");
        assertThat(r.alerteLivraison()).isFalse();
        assertThat(r.alertePhotos()).isFalse();
        assertThat(r.sousObjectif()).isTrue();
    }

    @Test
    void activeDriverWithoutTourneeIsListed() {
        data.livreur("Zoe");
        DashboardRow r = row("Zoe");
        assertThat(r.joursTravailles()).isZero();
        assertThat(r.nbDnr()).isZero();
        assertThat(r.tauxLivraison()).isNull();
        assertThat(r.tauxPhotos()).isNull();
        assertThat(r.sousObjectif()).isFalse();
    }

    @Test
    void activeDriverJoinedAfterPeriodIsNotListed() {
        data.livreur("Late", LocalDate.of(2026, 12, 5), true);
        assertThat(find("Late")).isEmpty();
    }

    @Test
    void inactiveDriverListedOnlyIfWorkedInPeriod() {
        data.tournee(data.livreur("Old1", LocalDate.of(2020, 1, 1), false), nov(10), 10, 10, 0, 10);
        data.tournee(data.livreur("Old2", LocalDate.of(2020, 1, 1), false), LocalDate.of(2026, 10, 10), 10, 10, 0, 10);
        assertThat(find("Old1")).hasValueSatisfying(r -> assertThat(r.actif()).isFalse());
        assertThat(find("Old2")).isEmpty();
    }

    @Test
    void underTargetFirstThenByName() {
        data.tournee(data.livreur("Bob"), nov(5), 10, 10, 0, 10);
        data.tournee(data.livreur("Alice"), nov(5), 10, 10, 0, 10);
        long zed = data.livreur("Zed");
        data.tournee(zed, nov(5), 10, 10, 1, 10);
        data.tournee(zed, nov(6), 10, 10, 1, 10);
        assertThat(rows()).extracting(DashboardRow::nom).containsExactly("Zed", "Alice", "Bob");
    }

    @Test
    void filtersByLivreur() {
        long alice = data.livreur("Alice");
        data.livreur("Bruno");
        assertThat(repository.findRows(FROM, TO, alice)).extracting(DashboardRow::livreurId).containsExactly(alice);
    }
}
