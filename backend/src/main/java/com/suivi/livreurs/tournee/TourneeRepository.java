package com.suivi.livreurs.tournee;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TourneeRepository extends JpaRepository<Tournee, Long>, JpaSpecificationExecutor<Tournee> {

    @Override
    @EntityGraph(attributePaths = "livreur")
    List<Tournee> findAll(Specification<Tournee> spec, Sort sort);

    boolean existsByLivreurIdAndDateTournee(Long livreurId, java.time.LocalDate dateTournee);
}
