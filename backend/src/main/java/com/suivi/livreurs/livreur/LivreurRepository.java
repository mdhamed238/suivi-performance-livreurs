package com.suivi.livreurs.livreur;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LivreurRepository extends JpaRepository<Livreur, Long> {

    List<Livreur> findAllByOrderByNomAsc();

    List<Livreur> findByActifOrderByNomAsc(boolean actif);
}
