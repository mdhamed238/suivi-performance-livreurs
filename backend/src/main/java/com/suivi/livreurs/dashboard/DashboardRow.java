package com.suivi.livreurs.dashboard;

import java.math.BigDecimal;

/** Indicateurs d'un livreur sur une période. Les taux sont null quand ils sont indéterminés. */
public record DashboardRow(Long livreurId, String nom, boolean actif, long joursTravailles,
                           long colisPrevus, long colisLivres, BigDecimal tauxLivraison,
                           long nbDnr, long photosConformes, BigDecimal tauxPhotos,
                           boolean alerteLivraison, boolean alertePhotos, boolean alerteDnr, boolean sousObjectif) {
}
