import { Pipe, PipeTransform } from '@angular/core';

/** Ratio (0–1) → « 97,96 % » ; null → « indéterminé ». */
@Pipe({ name: 'taux' })
export class TauxPipe implements PipeTransform {
  transform(v: number | null | undefined): string {
    if (v === null || v === undefined) {
      return 'indéterminé';
    }
    // Troncature (et non arrondi) : un livreur à 97,996 % ne doit pas s'afficher « 98,00 % » alors qu'il est signalé.
    // Le petit epsilon absorbe les erreurs de flottant (0,9796 × 10000 = 9795,999…).
    const centiemes = Math.floor(v * 10000 + 1e-6) / 100;
    return centiemes.toFixed(2).replace('.', ',') + ' %';
  }
}
