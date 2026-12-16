import { Pipe, PipeTransform } from '@angular/core';

/** Ratio (0–1) → « 97,96 % » ; null → « indéterminé ». */
@Pipe({ name: 'taux' })
export class TauxPipe implements PipeTransform {
  transform(v: number | null | undefined): string {
    if (v === null || v === undefined) {
      return 'indéterminé';
    }
    return (v * 100).toFixed(2).replace('.', ',') + ' %';
  }
}
