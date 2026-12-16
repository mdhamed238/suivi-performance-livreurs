package com.suivi.livreurs.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.suivi.livreurs.TestcontainersConfiguration;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ConfigTest {

    @Autowired
    Clock clock;

    @Autowired
    ObjectifsProperties objectifs;

    @Test
    void clockIsParis() {
        assertThat(clock.getZone()).isEqualTo(ZoneId.of("Europe/Paris"));
    }

    @Test
    void objectifsAreBoundFromConfig() {
        assertThat(objectifs.tauxLivraisonMin()).isEqualByComparingTo(new BigDecimal("0.98"));
        assertThat(objectifs.tauxPhotosMin()).isEqualByComparingTo(new BigDecimal("0.95"));
        assertThat(objectifs.dnrSeuil()).isEqualTo(2);
    }
}
