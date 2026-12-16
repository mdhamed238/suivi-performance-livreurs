package com.suivi.livreurs.stats;

import com.suivi.livreurs.common.InvalidRequestException;
import com.suivi.livreurs.common.Periode;
import com.suivi.livreurs.livreur.LivreurDto;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final StatsRepository repository;

    public StatsController(StatsRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/taux-livraison")
    public List<TauxLivreur> tauxLivraison(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        Periode.valider(from, to);
        return repository.tauxLivraison(from, to);
    }

    @GetMapping("/dnr")
    public List<CumulDnr> dnr(@RequestParam LocalDate from, @RequestParam LocalDate to,
                              @RequestParam(defaultValue = "3") int min) {
        Periode.valider(from, to);
        if (min < 1) {
            throw new InvalidRequestException("min", "Le seuil doit être supérieur ou égal à 1");
        }
        return repository.cumulDnr(from, to, min);
    }

    @GetMapping("/sans-tournee")
    public List<LivreurDto> sansTournee(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        Periode.valider(from, to);
        return repository.actifsSansTournee(from, to);
    }
}
