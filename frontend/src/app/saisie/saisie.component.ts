import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DateFrPipe } from '../shared/date-fr.pipe';
import { ApiService } from '../api/api.service';
import { CreateTournee, Livreur, ProblemDetail } from '../api/models';
import { todayParis } from '../shared/dates';
import { messageErreur } from '../shared/erreurs';
import { coherentCountsValidator } from './tournee-validators';

type Champ = 'livreurId' | 'dateTournee' | 'colisPrevus' | 'colisLivres' | 'dnr' | 'photosConformes';

/** Erreur du validateur de groupe → champ sous lequel l'afficher. */
const ERREURS_GROUPE: Record<string, { champ: Champ; message: string }> = {
  livresSupPrevus: { champ: 'colisLivres', message: 'Ne peut pas dépasser les colis prévus' },
  dnrSupLivres: { champ: 'dnr', message: 'Ne peut pas dépasser les colis livrés' },
  photosSupLivres: { champ: 'photosConformes', message: 'Ne peut pas dépasser les colis livrés' },
};

function compteur(): FormControl<number | null> {
  return new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]);
}

@Component({
  selector: 'app-saisie',
  imports: [ReactiveFormsModule],
  templateUrl: './saisie.component.html',
})
export class SaisieComponent {
  private readonly api = inject(ApiService);

  readonly aujourdhui = todayParis();
  readonly livreurs = signal<Livreur[]>([]);
  readonly enCours = signal(false);
  readonly succes = signal<string | null>(null);
  readonly erreurGlobale = signal<string | null>(null);
  readonly erreursServeur = signal<Record<string, string>>({});

  readonly form = new FormGroup(
    {
      livreurId: new FormControl<number | null>(null, Validators.required),
      dateTournee: new FormControl<string>(this.aujourdhui, Validators.required),
      colisPrevus: compteur(),
      colisLivres: compteur(),
      dnr: compteur(),
      photosConformes: compteur(),
    },
    { validators: coherentCountsValidator },
  );

  constructor() {
    this.api.getLivreurs(true).subscribe({
      next: l => this.livreurs.set(l),
      error: (e: HttpErrorResponse) => this.erreurGlobale.set(messageErreur(e)),
    });
    // Une erreur renvoyée par le serveur disparaît dès que l'utilisateur modifie le champ concerné.
    for (const [champ, control] of Object.entries<AbstractControl>(this.form.controls)) {
      control.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
        if (champ in this.erreursServeur()) {
          const { [champ]: _, ...reste } = this.erreursServeur();
          this.erreursServeur.set(reste);
        }
      });
    }
  }

  /** Message à afficher sous un champ : erreur locale (si touché) puis erreur renvoyée par le serveur. */
  erreur(champ: Champ): string | null {
    const control = this.form.controls[champ];
    if (control.touched && control.errors) {
      if (control.errors['required']) return 'Champ obligatoire';
      if (control.errors['min'] || control.errors['pattern']) return 'Doit être un entier positif ou nul';
    }
    if (control.touched && this.form.errors) {
      for (const [cle, { champ: cible, message }] of Object.entries(ERREURS_GROUPE)) {
        if (cible === champ && this.form.errors[cle]) return message;
      }
    }
    return this.erreursServeur()[champ] ?? null;
  }

  enregistrer(): void {
    this.succes.set(null);
    this.erreurGlobale.set(null);
    this.erreursServeur.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.api.createTournee(this.form.getRawValue() as CreateTournee).subscribe({
      next: t => {
        this.enCours.set(false);
        this.succes.set(`Tournée enregistrée (${t.livreurNom}, ${new DateFrPipe().transform(t.dateTournee)})`);
        // On garde livreur et date pour enchaîner les saisies.
        this.form.patchValue({ colisPrevus: null, colisLivres: null, dnr: null, photosConformes: null });
        this.form.markAsUntouched();
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        const problem = e.error as ProblemDetail | null;
        if (e.status === 400 && problem?.errors) {
          this.erreursServeur.set(problem.errors);
        } else {
          this.erreurGlobale.set(messageErreur(e));
        }
      },
    });
  }
}
