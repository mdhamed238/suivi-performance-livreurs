import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from '../api/models';

/** Message lisible à partir d'une erreur HTTP (ProblemDetail du backend). */
export function messageErreur(e: HttpErrorResponse): string {
  if (e.status === 0) {
    return 'Serveur injoignable';
  }
  const problem = e.error as ProblemDetail | null;
  const champs = problem?.errors ? Object.values(problem.errors) : [];
  if (champs.length > 0) {
    return champs.join(' ; ');
  }
  return problem?.detail ?? 'Erreur inattendue';
}
