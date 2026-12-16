package com.suivi.livreurs.tournee;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Livrés ≤ prévus, DNR ≤ livrés, photos conformes ≤ livrés. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = CoherentCountsValidator.class)
public @interface CoherentCounts {

    String message() default "Compteurs incohérents";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
