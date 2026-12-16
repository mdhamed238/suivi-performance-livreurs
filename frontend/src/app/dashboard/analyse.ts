import { DashboardRow, Objectifs } from '../api/models';
import { addDays } from '../shared/dates';

/** Totaux de l'équipe sur la période. Les taux globaux sont calculés en somme / somme, comme côté serveur. */
export interface Synthese {
  livreurs: number;
  sousObjectif: number;
  tournees: number;
  colisPrevus: number;
  colisLivres: number;
  tauxLivraison: number | null;
  nbDnr: number;
  photosConformes: number;
  tauxPhotos: number | null;
}

/** Évolution d'un livreur par rapport à la période précédente : écarts de taux en points, écart de DNR. */
export interface Evolution {
  livraison: number | null;
  photos: number | null;
  dnr: number | null;
}

const ratio = (num: number, den: number): number | null => (den === 0 ? null : num / den);

export function synthese(rows: DashboardRow[]): Synthese {
  const somme = (f: (r: DashboardRow) => number) => rows.reduce((acc, r) => acc + f(r), 0);
  const colisPrevus = somme(r => r.colisPrevus);
  const colisLivres = somme(r => r.colisLivres);
  const photosConformes = somme(r => r.photosConformes);
  return {
    livreurs: rows.length,
    sousObjectif: rows.filter(r => r.sousObjectif).length,
    tournees: somme(r => r.joursTravailles),
    colisPrevus,
    colisLivres,
    tauxLivraison: ratio(colisLivres, colisPrevus),
    nbDnr: somme(r => r.nbDnr),
    photosConformes,
    tauxPhotos: ratio(photosConformes, colisLivres),
  };
}

/** Période de même durée qui se termine la veille du début (bornes incluses). */
export function periodePrecedente(from: string, to: string): { from: string; to: string } {
  const jours = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  return { from: addDays(from, -jours), to: addDays(from, -1) };
}

// Le petit epsilon évite qu'une erreur de flottant (0,98 × 50 = 49,000…01) ne réclame un colis de trop.
const minimumRequis = (taux: number, base: number) => Math.ceil(taux * base - 1e-9);

/** Colis livrés supplémentaires qu'il aurait fallu pour atteindre le taux de livraison visé. */
export function colisManquants(r: DashboardRow, o: Objectifs): number {
  return Math.max(0, minimumRequis(o.tauxLivraisonMin, r.colisPrevus) - r.colisLivres);
}

/** Photos conformes supplémentaires qu'il aurait fallu pour atteindre le taux de photos visé. */
export function photosManquantes(r: DashboardRow, o: Objectifs): number {
  return Math.max(0, minimumRequis(o.tauxPhotosMin, r.colisLivres) - r.photosConformes);
}

export function comparer(actuel: DashboardRow[], precedent: DashboardRow[]): Map<number, Evolution> {
  const avant = new Map(precedent.map(r => [r.livreurId, r]));
  const ecart = (a: number | null, b: number | null | undefined) =>
    a === null || b === null || b === undefined ? null : (a - b) * 100;
  return new Map(
    actuel.map(r => {
      const p = avant.get(r.livreurId);
      return [r.livreurId, {
        livraison: ecart(r.tauxLivraison, p?.tauxLivraison),
        photos: ecart(r.tauxPhotos, p?.tauxPhotos),
        dnr: p ? r.nbDnr - p.nbDnr : null,
      }];
    }),
  );
}

/** « ↓ 3,50 pts », « ↑ 0,25 pt », « = 0,00 pt », « — » si non comparable. */
export function formatEcartPoints(points: number | null): string {
  if (points === null) {
    return '—';
  }
  const valeur = Math.abs(points).toFixed(2);
  const sens = valeur === '0.00' ? '=' : points > 0 ? '↑' : '↓';
  const unite = Math.abs(points) >= 2 ? 'pts' : 'pt';
  return `${sens} ${valeur.replace('.', ',')} ${unite}`;
}

/** « +2 », « −1 », « = », « — » si non comparable. */
export function formatEcartDnr(ecart: number | null): string {
  if (ecart === null) {
    return '—';
  }
  if (ecart === 0) {
    return '=';
  }
  return ecart > 0 ? `+${ecart}` : `−${Math.abs(ecart)}`;
}
