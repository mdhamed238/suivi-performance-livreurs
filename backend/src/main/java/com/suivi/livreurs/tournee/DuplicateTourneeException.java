package com.suivi.livreurs.tournee;

public class DuplicateTourneeException extends RuntimeException {

    public DuplicateTourneeException() {
        super("Une tournée existe déjà pour ce livreur à cette date");
    }
}
