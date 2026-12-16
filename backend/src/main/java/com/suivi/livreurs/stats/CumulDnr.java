package com.suivi.livreurs.stats;

/** DNR cumulés d'un livreur sur une période. */
public record CumulDnr(long livreurId, String nom, long tournees, long nbDnr) {
}
