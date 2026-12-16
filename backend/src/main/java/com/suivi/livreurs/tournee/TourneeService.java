package com.suivi.livreurs.tournee;

import com.suivi.livreurs.common.InvalidRequestException;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TourneeService {

    private static final Sort TRI = Sort.by(Sort.Order.desc("dateTournee"), Sort.Order.asc("livreur.nom"));

    private final TourneeRepository tournees;

    public TourneeService(TourneeRepository tournees) {
        this.tournees = tournees;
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
