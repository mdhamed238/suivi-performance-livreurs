package com.suivi.livreurs.tournee;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.time.LocalDate;

@CoherentCounts
public record CreateTourneeRequest(
        @NotNull(message = "Champ obligatoire") Long livreurId,
        @NotNull(message = "Champ obligatoire") LocalDate dateTournee,
        @NotNull(message = "Champ obligatoire") @PositiveOrZero(message = "Doit être positif ou nul") Integer colisPrevus,
        @NotNull(message = "Champ obligatoire") @PositiveOrZero(message = "Doit être positif ou nul") Integer colisLivres,
        @NotNull(message = "Champ obligatoire") @PositiveOrZero(message = "Doit être positif ou nul") Integer dnr,
        @NotNull(message = "Champ obligatoire") @PositiveOrZero(message = "Doit être positif ou nul") Integer photosConformes) {
}
