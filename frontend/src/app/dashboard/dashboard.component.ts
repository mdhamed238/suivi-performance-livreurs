import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../api/api.service';
import { DashboardRow, EvolutionJour, Livreur, Objectifs } from '../api/models';
import { addDays, Raccourci, todayParis } from '../shared/dates';
import { DateFrPipe } from '../shared/date-fr.pipe';
import { messageErreur } from '../shared/erreurs';
import { GraphiqueComponent } from '../shared/graphique.component';
import { RaccourcisComponent } from '../shared/raccourcis.component';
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
import { configDnr, configEcart, configEvolution } from './graphiques';

@Component({
  selector: 'app-dashboard',
  imports: [ReactiveFormsModule, TauxPipe, GraphiqueComponent, RaccourcisComponent, DateFrPipe],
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
  readonly chargement = signal(false);
  readonly jours = signal<EvolutionJour[] | null>(null);
  readonly erreurEvolution = signal<string | null>(null);
  readonly perimetre = signal('toute l\'équipe');

  readonly resume = computed(() => {
    const l = this.lignes();
    return l ? synthese(l) : null;
  });
  readonly resumePrecedent = computed(() => synthese(this.precedent()));
  readonly evolutions = computed(() => comparer(this.lignes() ?? [], this.precedent()));

  readonly graphiqueEvolution = computed(() => {
    const j = this.jours();
    const o = this.objectifs();
    return j && o ? configEvolution(j, o) : null;
  });
  readonly graphiqueEcartLivraison = computed(() => this.configLivreurs((r, o) => configEcart(r, o, 'livraison')));
  readonly graphiqueEcartPhotos = computed(() => this.configLivreurs((r, o) => configEcart(r, o, 'photos')));
  readonly graphiqueDnr = computed(() => this.configLivreurs(configDnr));
  /** Hauteur des graphiques en barres : une bande par livreur. */
  readonly hauteurBarres = computed(() => 60 + 28 * (this.lignes()?.length ?? 0));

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
    this.chargement.set(true);
    forkJoin({
      actuel: this.api.getDashboard(f),
      precedent: this.api.getDashboard({ ...prec, livreurId: f.livreurId }),
      // L'évolution est secondaire : son refus (période trop longue) ne doit pas masquer le tableau.
      evolution: this.api.getEvolution(f).pipe(
        map(jours => ({ jours, erreur: null as string | null })),
        catchError((e: HttpErrorResponse) => of({ jours: null, erreur: messageErreur(e) })),
      ),
    }).pipe(finalize(() => this.chargement.set(false))).subscribe({
      next: ({ actuel, precedent, evolution }) => {
        this.periodeComparee.set(prec);
        this.precedent.set(precedent);
        this.jours.set(evolution.jours);
        this.erreurEvolution.set(evolution.erreur);
        const livreur = this.livreurs().find(l => l.id === f.livreurId);
        this.perimetre.set(livreur ? livreur.nom : 'toute l\'équipe');
        this.lignes.set(actuel);
      },
      error: (e: HttpErrorResponse) => {
        this.lignes.set(null);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  appliquer(r: Raccourci): void {
    this.filtres.patchValue({ from: r.from, to: r.to });
    this.charger();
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

  private configLivreurs<T>(fabrique: (rows: DashboardRow[], o: Objectifs) => T): T | null {
    const l = this.lignes();
    const o = this.objectifs();
    return l && l.length > 0 && o ? fabrique(l, o) : null;
  }

  nombre(n: number): string {
    return n.toLocaleString('fr-FR');
  }
}
