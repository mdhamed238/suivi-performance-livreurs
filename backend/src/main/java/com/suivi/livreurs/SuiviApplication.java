package com.suivi.livreurs;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class SuiviApplication {

	public static void main(String[] args) {
		SpringApplication.run(SuiviApplication.class, args);
	}

}
