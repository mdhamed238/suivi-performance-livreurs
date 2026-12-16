package com.suivi.livreurs.tournee;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

final class TourneeSpecs {

    private TourneeSpecs() {
    }

    /** Filtre optionnel par livreur et par période (bornes incluses) ; un critère null est ignoré. */
    static Specification<Tournee> filtre(Long livreurId, LocalDate from, LocalDate to) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (livreurId != null) {
                predicates.add(cb.equal(root.get("livreur").get("id"), livreurId));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("dateTournee"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("dateTournee"), to));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
