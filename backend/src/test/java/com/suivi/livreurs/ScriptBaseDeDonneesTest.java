package com.suivi.livreurs;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;

/**
 * Le script livré à la racine (base-de-donnees.sql) doit rester identique aux migrations Flyway,
 * qui sont la source : schéma (db/migration) puis données de démonstration (db/seed).
 */
class ScriptBaseDeDonneesTest {

    private static final Path SCRIPT = Path.of("..", "base-de-donnees.sql");
    private static final Path SCHEMA = Path.of("src/main/resources/db/migration/V1__schema.sql");
    private static final Path SEED = Path.of("src/main/resources/db/seed/V2__seed.sql");

    @Test
    void rootScriptContainsTheSchemaThenTheSeedUnchanged() throws IOException {
        String script = Files.readString(SCRIPT);
        String schema = Files.readString(SCHEMA);
        String seed = Files.readString(SEED);

        assertThat(script)
                .as("base-de-donnees.sql n'est plus à jour : y recopier V1__schema.sql puis V2__seed.sql")
                .contains(schema)
                .contains(seed);
        assertThat(script.indexOf(schema)).isLessThan(script.indexOf(seed));
    }
}
