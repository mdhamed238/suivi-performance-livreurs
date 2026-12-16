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

export interface Raccourci {
  libelle: string;
  from: string;
  to: string;
}

/** Périodes usuelles proposées en un clic, calculées à partir du jour donné. */
export function raccourcisPeriode(aujourdhui: string): Raccourci[] {
  return [
    { libelle: '7 derniers jours', from: addDays(aujourdhui, -6), to: aujourdhui },
    { libelle: '30 derniers jours', from: addDays(aujourdhui, -29), to: aujourdhui },
    { libelle: '90 derniers jours', from: addDays(aujourdhui, -89), to: aujourdhui },
    { libelle: 'Mois en cours', from: `${aujourdhui.slice(0, 8)}01`, to: aujourdhui },
    { libelle: 'Mois précédent', ...moisPrecedent(aujourdhui) },
  ];
}
