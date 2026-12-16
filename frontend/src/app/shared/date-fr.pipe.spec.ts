import { DateFrPipe } from './date-fr.pipe';

describe('DateFrPipe', () => {
  const pipe = new DateFrPipe();

  it('affiche une date ISO au format français', () => {
    expect(pipe.transform('2026-12-04')).toBe('04/12/2026');
  });

  it('renvoie une chaîne vide sans date', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform('')).toBe('');
  });
});
