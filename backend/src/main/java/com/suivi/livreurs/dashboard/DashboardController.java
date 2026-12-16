package com.suivi.livreurs.dashboard;

import com.suivi.livreurs.common.Periode;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardRepository repository;

    public DashboardController(DashboardRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<DashboardRow> dashboard(@RequestParam LocalDate from,
                                        @RequestParam LocalDate to,
                                        @RequestParam(required = false) Long livreurId) {
        Periode.valider(from, to);
        return repository.findRows(from, to, livreurId);
    }
}
