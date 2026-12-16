package com.suivi.livreurs.stats;

import java.math.BigDecimal;

/** Taux de livraison d'un livreur sur une période : total livrés / total prévus (null si aucun colis prévu). */
public record TauxLivreur(long livreurId, String nom, long tournees, long colisPrevus, long colisLivres,
                          BigDecimal tauxLivraison) {
}
