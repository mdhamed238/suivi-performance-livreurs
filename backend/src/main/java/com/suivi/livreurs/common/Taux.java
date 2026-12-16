package com.suivi.livreurs.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Taux {

    private Taux() {
    }

    /** Ratio numérateur / dénominateur, ou {@code null} (indéterminé) si le dénominateur est nul. */
    public static BigDecimal of(long numerateur, long denominateur) {
        if (denominateur == 0) {
            return null;
        }
        return BigDecimal.valueOf(numerateur).divide(BigDecimal.valueOf(denominateur), 6, RoundingMode.HALF_UP);
    }
}
