package com.suivi.livreurs.tournee;

import com.suivi.livreurs.common.InvalidRequestException;
import com.suivi.livreurs.livreur.Livreur;
import com.suivi.livreurs.livreur.LivreurRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TourneeService {

    private static final String CONTRAINTE_UNICITE = "uq_tournee_livreur_jour";

    private static final Sort TRI = Sort.by(Sort.Order.desc("dateTournee"), Sort.Order.asc("livreur.nom"));

    private final TourneeRepository tournees;
    private final LivreurRepository livreurs;
    private final Clock clock;

    public TourneeService(TourneeRepository tournees, LivreurRepository livreurs, Clock clock) {
        this.tournees = tournees;
        this.livreurs = livreurs;
        this.clock = clock;
    }

    @Transactional
    public TourneeDto create(CreateTourneeRequest r) {
        Livreur livreur = livreurs.findById(r.livreurId())
                .orElseThrow(() -> new InvalidRequestException("livreurId", "Livreur inconnu"));
        if (!livreur.isActif()) {
            throw new InvalidRequestException("livreurId", "Livreur inactif");
        }
        if (r.dateTournee().isAfter(LocalDate.now(clock))) {
            throw new InvalidRequestException("dateTournee", "La date ne peut pas être dans le futur");
        }
        if (r.dateTournee().isBefore(livreur.getDateEntree())) {
            throw new InvalidRequestException("dateTournee", "Date antérieure à l'entrée du livreur");
        }
        if (tournees.existsByLivreurIdAndDateTournee(livreur.getId(), r.dateTournee())) {
            throw new DuplicateTourneeException();
        }
        try {
            Tournee saved = tournees.saveAndFlush(new Tournee(livreur, r.dateTournee(),
                    r.colisPrevus(), r.colisLivres(), r.dnr(), r.photosConformes()));
            return TourneeDto.from(saved);
        } catch (DataIntegrityViolationException e) {
            // Saisie concurrente du même livreur/jour : la contrainte unique a tranché.
            if (violeUniciteLivreurJour(e)) {
                throw new DuplicateTourneeException();
            }
            throw e;
        }
    }

    private static boolean violeUniciteLivreurJour(Throwable e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof ConstraintViolationException cve) {
                return CONTRAINTE_UNICITE.equalsIgnoreCase(cve.getConstraintName());
            }
        }
        return false;
    }

    @Transactional(readOnly = true)
    public List<TourneeDto> list(Long livreurId, LocalDate from, LocalDate to) {
        validatePeriod(from, to);
        return tournees.findAll(TourneeSpecs.filtre(livreurId, from, to), TRI).stream()
                .map(TourneeDto::from)
                .toList();
    }

    public static void validatePeriod(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException("from", "La date de début doit être antérieure ou égale à la date de fin");
        }
    }
}
