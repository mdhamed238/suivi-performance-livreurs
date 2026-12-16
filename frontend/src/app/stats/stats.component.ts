import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../api/api.service';
import { CumulDnr, Livreur, TauxLivreur } from '../api/models';
import { moisPrecedent, Raccourci, todayParis } from '../shared/dates';
import { DateFrPipe } from '../shared/date-fr.pipe';
import { RaccourcisComponent } from '../shared/raccourcis.component';
import { messageErreur } from '../shared/erreurs';
import { TauxPipe } from '../shared/taux.pipe';

interface Resultats {
  taux: TauxLivreur[];
  dnr: CumulDnr[];
  sansTournee: Livreur[];
  to: string;
  dnrMin: number;
}

/** Les trois statistiques demandées, sur une période choisie (par défaut le mois précédent). */
@Component({
  selector: 'app-stats',
  imports: [ReactiveFormsModule, TauxPipe, RaccourcisComponent, DateFrPipe],
  templateUrl: './stats.component.html',
})
export class StatsComponent {
  private readonly api = inject(ApiService);
  private readonly defaut = moisPrecedent(todayParis());

  readonly resultats = signal<Resultats | null>(null);
  readonly erreur = signal<string | null>(null);
  readonly chargement = signal(false);

  readonly filtres = new FormGroup({
    from: new FormControl(this.defaut.from, { nonNullable: true, validators: Validators.required }),
    to: new FormControl(this.defaut.to, { nonNullable: true, validators: Validators.required }),
    dnrMin: new FormControl(3, { nonNullable: true, validators: [Validators.required, Validators.min(1)] }),
  });

  constructor() {
    this.charger();
  }

  charger(): void {
    const c = this.filtres.controls;
    if (c.dnrMin.invalid || !Number.isInteger(c.dnrMin.value)) {
      this.resultats.set(null);
      this.erreur.set('Le seuil de DNR doit être un entier supérieur ou égal à 1');
      return;
    }
    if (this.filtres.invalid) {
      this.resultats.set(null);
      this.erreur.set('Choisir une date de début et une date de fin');
      return;
    }
    this.erreur.set(null);
    const { from, to, dnrMin } = this.filtres.getRawValue();
    this.chargement.set(true);
    forkJoin({
      taux: this.api.getStatsTaux({ from, to }),
      dnr: this.api.getStatsDnr({ from, to, min: dnrMin }),
      sansTournee: this.api.getStatsSansTournee({ from, to }),
    }).pipe(finalize(() => this.chargement.set(false))).subscribe({
      next: r => this.resultats.set({ ...r, to, dnrMin }),
      error: (e: HttpErrorResponse) => {
        this.resultats.set(null);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  appliquer(r: Raccourci): void {
    this.filtres.patchValue({ from: r.from, to: r.to });
    this.charger();
  }
}
