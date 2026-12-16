package com.suivi.livreurs.tournee;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class CoherentCountsValidator implements ConstraintValidator<CoherentCounts, CreateTourneeRequest> {

    @Override
    public boolean isValid(CreateTourneeRequest r, ConstraintValidatorContext context) {
        if (r == null) {
            return true;
        }
        context.disableDefaultConstraintViolation();
        boolean valid = true;
        valid &= check(r.colisLivres(), r.colisPrevus(), "colisLivres", "Ne peut pas dépasser les colis prévus", context);
        valid &= check(r.dnr(), r.colisLivres(), "dnr", "Ne peut pas dépasser les colis livrés", context);
        valid &= check(r.photosConformes(), r.colisLivres(), "photosConformes", "Ne peut pas dépasser les colis livrés", context);
        return valid;
    }

    /** Vérifie valeur ≤ plafond ; ignorée si l'une des deux est absente (déjà signalé par @NotNull). */
    private static boolean check(Integer valeur, Integer plafond, String field, String message, ConstraintValidatorContext context) {
        if (valeur == null || plafond == null || valeur <= plafond) {
            return true;
        }
        context.buildConstraintViolationWithTemplate(message).addPropertyNode(field).addConstraintViolation();
        return false;
    }
}
