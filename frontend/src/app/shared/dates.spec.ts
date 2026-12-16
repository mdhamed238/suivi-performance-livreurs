import { addDays, todayParis } from './dates';

describe('dates', () => {
  it('ajoute ou retire des jours sur une date ISO', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-16', -29)).toBe('2026-11-17');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it("renvoie la date du jour au format ISO", () => {
    expect(todayParis()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
