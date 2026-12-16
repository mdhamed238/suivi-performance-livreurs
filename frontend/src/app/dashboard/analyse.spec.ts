import { DashboardRow } from '../api/models';
import { colisManquants, comparer, formatEcartDnr, formatEcartPoints, periodePrecedente, photosManquantes, synthese } from './analyse';

const OBJECTIFS = { tauxLivraisonMin: 0.98, tauxPhotosMin: 0.95, dnrSeuil: 2 };

function row(r: Partial<DashboardRow>): DashboardRow {
  return {
    livreurId: 1, nom: 'X', actif: true, joursTravailles: 10, colisPrevus: 100, colisLivres: 100,
    tauxLivraison: 1, nbDnr: 0, photosConformes: 100, tauxPhotos: 1,
    alerteLivraison: false, alertePhotos: false, alerteDnr: false, sousObjectif: false, ...r,
  };
}

describe('synthese', () => {
  it('additionne les livreurs et calcule les taux globaux en somme / somme', () => {
    const s = synthese([
      row({ joursTravailles: 10, colisPrevus: 100, colisLivres: 100, photosConformes: 90, nbDnr: 1 }),
      row({ joursTravailles: 5, colisPrevus: 10, colisLivres: 0, photosConformes: 0, nbDnr: 2, sousObjectif: true }),
    ]);
    expect(s.livreurs).toBe(2);
    expect(s.sousObjectif).toBe(1);
    expect(s.tournees).toBe(15);
    expect(s.colisPrevus).toBe(110);
    expect(s.colisLivres).toBe(100);
    expect(s.tauxLivraison).toBeCloseTo(100 / 110, 10);
    expect(s.tauxPhotos).toBeCloseTo(0.9, 10);
    expect(s.nbDnr).toBe(3);
  });

  it('donne des taux indéterminés sans colis', () => {
    const s = synthese([row({ joursTravailles: 0, colisPrevus: 0, colisLivres: 0, photosConformes: 0 })]);
    expect(s.tauxLivraison).toBeNull();
    expect(s.tauxPhotos).toBeNull();
    expect(synthese([]).tauxLivraison).toBeNull();
  });
});

describe('periodePrecedente', () => {
  it('donne la période de même durée qui se termine la veille', () => {
    expect(periodePrecedente('2026-11-17', '2026-12-16')).toEqual({ from: '2026-10-18', to: '2026-11-16' });
    expect(periodePrecedente('2026-12-16', '2026-12-16')).toEqual({ from: '2026-12-15', to: '2026-12-15' });
  });
});

describe('colisManquants', () => {
  it('compte les colis livrés manquants pour atteindre le taux visé', () => {
    expect(colisManquants(row({ colisPrevus: 100, colisLivres: 96 }), OBJECTIFS)).toBe(2);
    expect(colisManquants(row({ colisPrevus: 110, colisLivres: 100 }), OBJECTIFS)).toBe(8);
    expect(colisManquants(row({ colisPrevus: 100, colisLivres: 98 }), OBJECTIFS)).toBe(0);
    expect(colisManquants(row({ colisPrevus: 0, colisLivres: 0 }), OBJECTIFS)).toBe(0);
  });
});

describe('photosManquantes', () => {
  it('compte les photos conformes manquantes pour atteindre le taux visé', () => {
    expect(photosManquantes(row({ colisLivres: 100, photosConformes: 90 }), OBJECTIFS)).toBe(5);
    expect(photosManquantes(row({ colisLivres: 100, photosConformes: 95 }), OBJECTIFS)).toBe(0);
    expect(photosManquantes(row({ colisLivres: 0, photosConformes: 0 }), OBJECTIFS)).toBe(0);
  });
});

describe('comparer', () => {
  it('rapproche chaque livreur de sa ligne sur la période précédente', () => {
    const actuel = [row({ livreurId: 1, tauxLivraison: 0.96, tauxPhotos: 0.9, nbDnr: 2 }), row({ livreurId: 2 })];
    const precedent = [row({ livreurId: 1, tauxLivraison: 0.995, tauxPhotos: 0.9, nbDnr: 0 })];
    const evol = comparer(actuel, precedent);
    expect(evol.get(1)?.livraison).toBeCloseTo(-3.5, 10);
    expect(evol.get(1)?.photos).toBeCloseTo(0, 10);
    expect(evol.get(1)?.dnr).toBe(2);
    expect(evol.get(2)).toEqual({ livraison: null, photos: null, dnr: null });
  });

  it("n'invente pas d'écart quand un taux est indéterminé", () => {
    const evol = comparer([row({ livreurId: 1, tauxLivraison: null })], [row({ livreurId: 1, tauxLivraison: 0.99 })]);
    expect(evol.get(1)?.livraison).toBeNull();
  });
});

describe('formatEcartPoints', () => {
  it('affiche le sens et l’écart en points', () => {
    expect(formatEcartPoints(-3.5)).toBe('↓ 3,50 pts');
    expect(formatEcartPoints(0.25)).toBe('↑ 0,25 pt');
    expect(formatEcartPoints(0)).toBe('= 0,00 pt');
    expect(formatEcartPoints(0.004)).toBe('= 0,00 pt');
    expect(formatEcartPoints(null)).toBe('—');
  });
});

describe('formatEcartDnr', () => {
  it('affiche la variation du nombre de DNR', () => {
    expect(formatEcartDnr(2)).toBe('+2');
    expect(formatEcartDnr(-1)).toBe('−1');
    expect(formatEcartDnr(0)).toBe('=');
    expect(formatEcartDnr(null)).toBe('—');
  });
});
