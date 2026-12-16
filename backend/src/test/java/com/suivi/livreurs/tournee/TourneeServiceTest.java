package com.suivi.livreurs.tournee;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.suivi.livreurs.livreur.Livreur;
import com.suivi.livreurs.livreur.LivreurRepository;
import java.sql.SQLException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/** Seule la violation de l'unicité livreur/jour doit devenir un 409 « doublon ». */
class TourneeServiceTest {

    TourneeRepository tournees = mock(TourneeRepository.class);
    LivreurRepository livreurs = mock(LivreurRepository.class);
    TourneeService service;
    CreateTourneeRequest request = new CreateTourneeRequest(1L, LocalDate.of(2026, 12, 15), 10, 10, 0, 10);

    @BeforeEach
    void setUp() {
        Livreur livreur = mock(Livreur.class);
        when(livreur.isActif()).thenReturn(true);
        when(livreur.getId()).thenReturn(1L);
        when(livreur.getDateEntree()).thenReturn(LocalDate.of(2020, 1, 1));
        when(livreurs.findById(1L)).thenReturn(Optional.of(livreur));
        Clock clock = Clock.fixed(LocalDate.of(2026, 12, 16).atStartOfDay().toInstant(ZoneOffset.UTC), ZoneOffset.UTC);
        service = new TourneeService(tournees, livreurs, clock);
    }

    private static DataIntegrityViolationException violation(String constraint) {
        return new DataIntegrityViolationException("violation",
                new ConstraintViolationException("violation", new SQLException("violation"), constraint));
    }

    @Test
    void uniqueViolationRaceBecomesDuplicate() {
        when(tournees.saveAndFlush(any())).thenThrow(violation("uq_tournee_livreur_jour"));
        assertThatThrownBy(() -> service.create(request)).isInstanceOf(DuplicateTourneeException.class);
    }

    @Test
    void otherViolationIsNotReportedAsDuplicate() {
        when(tournees.saveAndFlush(any())).thenThrow(violation("tournees_livreur_id_fkey"));
        assertThatThrownBy(() -> service.create(request))
                .isInstanceOf(DataIntegrityViolationException.class)
                .isNotInstanceOf(DuplicateTourneeException.class);
    }
}
