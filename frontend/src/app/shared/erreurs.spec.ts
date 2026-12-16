import { HttpErrorResponse } from '@angular/common/http';
import { messageErreur } from './erreurs';

describe('messageErreur', () => {
  it('reprend les erreurs de champ du serveur', () => {
    const e = new HttpErrorResponse({ status: 400, error: { status: 400, detail: 'Requête invalide', errors: { from: 'Période invalide' } } });
    expect(messageErreur(e)).toBe('Période invalide');
  });

  it('reprend le détail du serveur', () => {
    const e = new HttpErrorResponse({ status: 409, error: { status: 409, detail: 'Doublon' } });
    expect(messageErreur(e)).toBe('Doublon');
  });

  it('signale un serveur injoignable', () => {
    expect(messageErreur(new HttpErrorResponse({ status: 0 }))).toBe('Serveur injoignable');
  });

  it('a un message par défaut', () => {
    expect(messageErreur(new HttpErrorResponse({ status: 500 }))).toBe('Erreur inattendue');
  });
});
