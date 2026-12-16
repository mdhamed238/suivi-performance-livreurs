import { TauxPipe } from './taux.pipe';

describe('TauxPipe', () => {
  const pipe = new TauxPipe();

  it('affiche indéterminé pour une valeur absente', () => {
    expect(pipe.transform(null)).toBe('indéterminé');
    expect(pipe.transform(undefined)).toBe('indéterminé');
  });

  it('affiche un pourcentage à 2 décimales au format français', () => {
    expect(pipe.transform(0.9796)).toBe('97,96 %');
    expect(pipe.transform(1)).toBe('100,00 %');
    expect(pipe.transform(0)).toBe('0,00 %');
  });

  it("tronque au lieu d'arrondir, pour ne jamais afficher un seuil atteint à tort", () => {
    expect(pipe.transform(0.97996)).toBe('97,99 %');
    expect(pipe.transform(0.94999)).toBe('94,99 %');
    expect(pipe.transform(0.9375)).toBe('93,75 %');
  });
});
