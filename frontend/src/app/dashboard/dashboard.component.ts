import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../api/api.service';
import { DashboardRow, Livreur, Objectifs } from '../api/models';
import { addDays, todayParis } from '../shared/dates';
import { messageErreur } from '../shared/erreurs';
import { TauxPipe } from '../shared/taux.pipe';
import {
  colisManquants,
  comparer,
  Evolution,
  formatEcartDnr,
  formatEcartPoints,
  periodePrecedente,
  photosManquantes,
  synthese,
} from './analyse';

@Component({
  selector: 'app-dashboard',
  imports: [ReactiveFormsModule, TauxPipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private readonly api = inject(ApiService);

  readonly livreurs = signal<Livreur[]>([]);
  readonly objectifs = signal<Objectifs | null>(null);
  readonly lignes = signal<DashboardRow[] | null>(null);
  readonly precedent = signal<DashboardRow[]>([]);
  readonly periodeComparee = signal<{ from: string; to: string } | null>(null);
  readonly erreur = signal<string | null>(null);

  readonly resume = computed(() => {
    const l = this.lignes();
    return l ? synthese(l) : null;
  });
  readonly resumePrecedent = computed(() => synthese(this.precedent()));
  readonly evolutions = computed(() => comparer(this.lignes() ?? [], this.precedent()));

  readonly formatEcartPoints = formatEcartPoints;
  readonly formatEcartDnr = formatEcartDnr;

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
    this.api.getObjectifs().subscribe({
      next: o => this.objectifs.set(o),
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
    const f = this.filtres.getRawValue();
    const prec = periodePrecedente(f.from, f.to);
    forkJoin({
      actuel: this.api.getDashboard(f),
      precedent: this.api.getDashboard({ ...prec, livreurId: f.livreurId }),
    }).subscribe({
      next: ({ actuel, precedent }) => {
        this.periodeComparee.set(prec);
        this.precedent.set(precedent);
        this.lignes.set(actuel);
      },
      error: (e: HttpErrorResponse) => {
        this.lignes.set(null);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  evolution(livreurId: number): Evolution {
    return this.evolutions().get(livreurId) ?? { livraison: null, photos: null, dnr: null };
  }

  /** « 2 colis livrés, 5 photos conformes » : ce qu'il aurait fallu pour atteindre les objectifs de taux. */
  aRattraper(r: DashboardRow): string {
    const o = this.objectifs();
    if (!o) {
      return '';
    }
    const parts: string[] = [];
    const colis = colisManquants(r, o);
    const photos = photosManquantes(r, o);
    if (r.alerteLivraison && colis > 0) {
      parts.push(`${colis} colis livrés`);
    }
    if (r.alertePhotos && photos > 0) {
      parts.push(`${photos} photo${photos > 1 ? 's' : ''} conforme${photos > 1 ? 's' : ''}`);
    }
    return parts.join(', ');
  }

  nombre(n: number): string {
    return n.toLocaleString('fr-FR');
  }
}
