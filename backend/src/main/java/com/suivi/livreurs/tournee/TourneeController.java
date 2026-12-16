package com.suivi.livreurs.tournee;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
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

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TourneeDto create(@Valid @RequestBody CreateTourneeRequest request) {
        return service.create(request);
    }
}
