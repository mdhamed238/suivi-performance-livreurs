package com.suivi.livreurs.livreur;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "livreurs")
public class Livreur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nom;

    @Column(name = "date_entree", nullable = false)
    private LocalDate dateEntree;

    @Column(nullable = false)
    private boolean actif;

    protected Livreur() {
    }

    public Long getId() {
        return id;
    }

    public String getNom() {
        return nom;
    }

    public LocalDate getDateEntree() {
        return dateEntree;
    }

    public boolean isActif() {
        return actif;
    }
}
