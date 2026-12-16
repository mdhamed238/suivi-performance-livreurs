package com.suivi.livreurs.tournee;

import com.suivi.livreurs.livreur.Livreur;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "tournees")
public class Tournee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "livreur_id", nullable = false)
    private Livreur livreur;

    @Column(name = "date_tournee", nullable = false)
    private LocalDate dateTournee;

    @Column(name = "colis_prevus", nullable = false)
    private Integer colisPrevus;

    @Column(name = "colis_livres", nullable = false)
    private Integer colisLivres;

    @Column(nullable = false)
    private Integer dnr;

    @Column(name = "photos_conformes", nullable = false)
    private Integer photosConformes;

    protected Tournee() {
    }

    public Tournee(Livreur livreur, LocalDate dateTournee, int colisPrevus, int colisLivres, int dnr, int photosConformes) {
        this.livreur = livreur;
        this.dateTournee = dateTournee;
        this.colisPrevus = colisPrevus;
        this.colisLivres = colisLivres;
        this.dnr = dnr;
        this.photosConformes = photosConformes;
    }

    public Long getId() {
        return id;
    }

    public Livreur getLivreur() {
        return livreur;
    }

    public LocalDate getDateTournee() {
        return dateTournee;
    }

    public Integer getColisPrevus() {
        return colisPrevus;
    }

    public Integer getColisLivres() {
        return colisLivres;
    }

    public Integer getDnr() {
        return dnr;
    }

    public Integer getPhotosConformes() {
        return photosConformes;
    }
}
