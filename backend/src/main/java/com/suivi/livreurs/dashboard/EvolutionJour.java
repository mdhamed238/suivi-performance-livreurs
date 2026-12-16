package com.suivi.livreurs.dashboard;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Totaux d'une journée (tous livreurs ou un seul). Les taux sont null quand ils sont indéterminés. */
public record EvolutionJour(LocalDate date, long tournees, long colisPrevus, long colisLivres,
                            BigDecimal tauxLivraison, long nbDnr, long photosConformes, BigDecimal tauxPhotos) {
}
