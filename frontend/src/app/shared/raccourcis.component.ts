import { Component, output } from '@angular/core';
import { Raccourci, raccourcisPeriode, todayParis } from './dates';

/** Boutons de période rapide placés sous les filtres de date. */
@Component({
  selector: 'app-raccourcis',
  template: `
    <div class="raccourcis" role="group" aria-label="Périodes rapides">
      @for (r of raccourcis; track r.libelle) {
        <button type="button" (click)="choisir.emit(r)">{{ r.libelle }}</button>
      }
    </div>
  `,
})
export class RaccourcisComponent {
  readonly raccourcis = raccourcisPeriode(todayParis());
  readonly choisir = output<Raccourci>();
}
