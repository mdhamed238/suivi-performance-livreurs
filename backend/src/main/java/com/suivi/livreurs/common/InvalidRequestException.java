package com.suivi.livreurs.common;

/** Erreur de validation métier rattachée à un champ de la requête (réponse 400). */
public class InvalidRequestException extends RuntimeException {

    private final String field;

    public InvalidRequestException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
