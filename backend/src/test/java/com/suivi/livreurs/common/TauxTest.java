package com.suivi.livreurs.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class TauxTest {

    @Test
    void dividesAtScale6() {
        assertThat(Taux.of(96, 100)).isEqualTo(new BigDecimal("0.960000"));
    }

    @Test
    void zeroOverZeroIsNull() {
        assertThat(Taux.of(0, 0)).isNull();
    }

    @Test
    void anythingOverZeroIsNull() {
        assertThat(Taux.of(5, 0)).isNull();
    }
}
