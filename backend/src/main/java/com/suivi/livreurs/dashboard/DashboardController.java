package com.suivi.livreurs.dashboard;

import com.suivi.livreurs.common.InvalidRequestException;
import com.suivi.livreurs.common.ObjectifsProperties;
import com.suivi.livreurs.common.Periode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private static final int EVOLUTION_JOURS_MAX = 366;

    private final DashboardRepository repository;
    private final ObjectifsProperties objectifs;

    public DashboardController(DashboardRepository repository, ObjectifsProperties objectifs) {
        this.repository = repository;
        this.objectifs = objectifs;
    }

    @GetMapping
    public List<DashboardRow> dashboard(@RequestParam LocalDate from,
                                        @RequestParam LocalDate to,
                                        @RequestParam(required = false) Long livreurId) {
        Periode.valider(from, to);
        return repository.findRows(from, to, livreurId);
    }

    @GetMapping("/evolution")
    public List<EvolutionJour> evolution(@RequestParam LocalDate from,
                                         @RequestParam LocalDate to,
                                         @RequestParam(required = false) Long livreurId) {
        Periode.valider(from, to);
        if (ChronoUnit.DAYS.between(from, to) + 1 > EVOLUTION_JOURS_MAX) {
            throw new InvalidRequestException("from", "Période limitée à " + EVOLUTION_JOURS_MAX + " jours pour l'évolution");
        }
        return repository.findEvolution(from, to, livreurId);
    }

    /** Seuils configurés, pour que l'interface affiche les mêmes objectifs que ceux du calcul. */
    @GetMapping("/objectifs")
    public ObjectifsProperties objectifs() {
        return objectifs;
    }
}
