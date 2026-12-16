package com.suivi.livreurs.livreur;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/livreurs")
public class LivreurController {

    private final LivreurRepository repository;

    public LivreurController(LivreurRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<LivreurDto> list(@RequestParam(required = false) Boolean actif) {
        var livreurs = actif == null ? repository.findAllByOrderByNomAsc() : repository.findByActifOrderByNomAsc(actif);
        return livreurs.stream().map(LivreurDto::from).toList();
    }
}
