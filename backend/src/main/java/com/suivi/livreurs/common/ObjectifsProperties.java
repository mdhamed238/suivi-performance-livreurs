package com.suivi.livreurs.common;

import java.math.BigDecimal;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Seuils des objectifs : alerte si taux < min, ou si nombre de DNR >= seuil. */
@ConfigurationProperties(prefix = "objectifs")
public record ObjectifsProperties(BigDecimal tauxLivraisonMin, BigDecimal tauxPhotosMin, int dnrSeuil) {
}
