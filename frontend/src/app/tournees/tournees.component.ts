import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../api/api.service';
import { Livreur, Tournee } from '../api/models';
import { messageErreur } from '../shared/erreurs';
import { DateFrPipe } from '../shared/date-fr.pipe';
import { TauxPipe } from '../shared/taux.pipe';

@Component({
  selector: 'app-tournees',
  imports: [ReactiveFormsModule, TauxPipe, DateFrPipe],
  templateUrl: './tournees.component.html',
})
export class TourneesComponent {
  private readonly api = inject(ApiService);

  readonly livreurs = signal<Livreur[]>([]);
  readonly tournees = signal<Tournee[] | null>(null);
  readonly erreur = signal<string | null>(null);
  readonly chargement = signal(false);

  readonly filtres = new FormGroup({
    livreurId: new FormControl<number | null>(null),
    from: new FormControl<string>(''),
    to: new FormControl<string>(''),
  });

  constructor() {
    this.api.getLivreurs().subscribe({
      next: l => this.livreurs.set(l),
      error: (e: HttpErrorResponse) => this.erreur.set(messageErreur(e)),
    });
    this.charger();
  }

  charger(): void {
    this.erreur.set(null);
    this.chargement.set(true);
    this.api.getTournees(this.filtres.getRawValue()).pipe(finalize(() => this.chargement.set(false))).subscribe({
      next: t => this.tournees.set(t),
      error: (e: HttpErrorResponse) => {
        this.tournees.set(null);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
