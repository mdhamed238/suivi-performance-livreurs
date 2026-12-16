import { addDays, moisPrecedent, raccourcisPeriode, todayParis } from './dates';

describe('dates', () => {
  it('ajoute ou retire des jours sur une date ISO', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-16', -29)).toBe('2026-11-17');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it("renvoie la date du jour au format ISO", () => {
    expect(todayParis()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('donne le mois calendaire précédent, bornes incluses', () => {
    expect(moisPrecedent('2026-12-16')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(moisPrecedent('2026-03-31')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(moisPrecedent('2026-01-05')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  it('propose des raccourcis de période se terminant aujourd’hui ou sur le mois précédent', () => {
    expect(raccourcisPeriode('2026-12-16')).toEqual([
      { libelle: '7 derniers jours', from: '2026-12-10', to: '2026-12-16' },
      { libelle: '30 derniers jours', from: '2026-11-17', to: '2026-12-16' },
      { libelle: '90 derniers jours', from: '2026-09-18', to: '2026-12-16' },
      { libelle: 'Mois en cours', from: '2026-12-01', to: '2026-12-16' },
      { libelle: 'Mois précédent', from: '2026-11-01', to: '2026-11-30' },
    ]);
  });
});
