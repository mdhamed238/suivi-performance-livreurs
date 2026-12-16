package com.suivi.livreurs.tournee;

import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tournees")
public class TourneeController {

    private final TourneeService service;

    public TourneeController(TourneeService service) {
        this.service = service;
    }

    @GetMapping
    public List<TourneeDto> list(@RequestParam(required = false) Long livreurId,
                                 @RequestParam(required = false) LocalDate from,
                                 @RequestParam(required = false) LocalDate to) {
        return service.list(livreurId, from, to);
    }
}
