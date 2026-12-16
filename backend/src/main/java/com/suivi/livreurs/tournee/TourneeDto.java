package com.suivi.livreurs.tournee;

import com.suivi.livreurs.common.Taux;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TourneeDto(Long id, Long livreurId, String livreurNom, LocalDate dateTournee,
                         int colisPrevus, int colisLivres, int dnr, int photosConformes,
                         BigDecimal tauxLivraison, BigDecimal tauxPhotos) {

    static TourneeDto from(Tournee t) {
        return new TourneeDto(t.getId(), t.getLivreur().getId(), t.getLivreur().getNom(), t.getDateTournee(),
                t.getColisPrevus(), t.getColisLivres(), t.getDnr(), t.getPhotosConformes(),
                Taux.of(t.getColisLivres(), t.getColisPrevus()),
                Taux.of(t.getPhotosConformes(), t.getColisLivres()));
    }
}
