package com.suivi.livreurs.livreur;

import java.time.LocalDate;

public record LivreurDto(Long id, String nom, LocalDate dateEntree, boolean actif) {

    static LivreurDto from(Livreur l) {
        return new LivreurDto(l.getId(), l.getNom(), l.getDateEntree(), l.isActif());
    }
}
