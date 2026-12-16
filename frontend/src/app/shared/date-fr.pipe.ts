import { Pipe, PipeTransform } from '@angular/core';

/** Date ISO yyyy-MM-dd affichée au format français dd/MM/yyyy. */
@Pipe({ name: 'dateFr' })
export class DateFrPipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    if (!iso) {
      return '';
    }
    const [a, m, j] = iso.split('-');
    return `${j}/${m}/${a}`;
  }
}
