import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Cohérence des compteurs d'une tournée (mêmes règles que le backend) :
 * livrés ≤ prévus, DNR ≤ livrés, photos conformes ≤ livrés.
 * Une comparaison est ignorée si l'une des valeurs manque (signalé par « required »).
 */
export const coherentCountsValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const v = (name: string): number | null => {
    const value = group.get(name)?.value;
    return value === null || value === undefined || value === '' ? null : Number(value);
  };
  const depasse = (valeur: number | null, plafond: number | null) =>
    valeur !== null && plafond !== null && valeur > plafond;

  const prevus = v('colisPrevus');
  const livres = v('colisLivres');
  const errors: ValidationErrors = {};
  if (depasse(livres, prevus)) {
    errors['livresSupPrevus'] = true;
  }
  if (depasse(v('dnr'), livres)) {
    errors['dnrSupLivres'] = true;
  }
  if (depasse(v('photosConformes'), livres)) {
    errors['photosSupLivres'] = true;
  }
  return Object.keys(errors).length > 0 ? errors : null;
};
