/** Date du jour à Paris, au format ISO yyyy-MM-dd. */
export function todayParis(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
}

/** Ajoute n jours (négatif pour retirer) à une date ISO yyyy-MM-dd. */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Mois calendaire précédent la date ISO donnée, bornes incluses. */
export function moisPrecedent(iso: string): { from: string; to: string } {
  const [y, m] = iso.split('-').map(Number);
  const debut = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
  const fin = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);
  return { from: debut, to: fin };
}
