package com.suivi.livreurs.common;

import java.time.LocalDate;

public final class Periode {

    private Periode() {
    }

    /** Refuse une période inversée ; une borne absente est acceptée (filtre ouvert). */
    public static void valider(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException("from", "La date de début doit être antérieure ou égale à la date de fin");
        }
    }
}
