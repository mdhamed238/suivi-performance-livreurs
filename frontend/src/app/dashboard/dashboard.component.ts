import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../api/api.service';
import { DashboardRow, Livreur } from '../api/models';
import { addDays, todayParis } from '../shared/dates';
import { messageErreur } from '../shared/erreurs';
import { TauxPipe } from '../shared/taux.pipe';

@Component({
  selector: 'app-dashboard',
  imports: [ReactiveFormsModule, TauxPipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private readonly api = inject(ApiService);

  readonly livreurs = signal<Livreur[]>([]);
  readonly lignes = signal<DashboardRow[] | null>(null);
  readonly erreur = signal<string | null>(null);

  // Période par défaut : les 30 derniers jours, aujourd'hui inclus.
  readonly filtres = new FormGroup({
    from: new FormControl<string>(addDays(todayParis(), -29), { nonNullable: true, validators: Validators.required }),
    to: new FormControl<string>(todayParis(), { nonNullable: true, validators: Validators.required }),
    livreurId: new FormControl<number | null>(null),
  });

  constructor() {
    this.api.getLivreurs().subscribe({
      next: l => this.livreurs.set(l),
      error: (e: HttpErrorResponse) => this.erreur.set(messageErreur(e)),
    });
    this.charger();
  }

  charger(): void {
    if (this.filtres.invalid) {
      this.lignes.set(null);
      this.erreur.set('Choisir une date de début et une date de fin');
      return;
    }
    this.erreur.set(null);
    this.api.getDashboard(this.filtres.getRawValue()).subscribe({
      next: l => this.lignes.set(l),
      error: (e: HttpErrorResponse) => {
        this.lignes.set(null);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
