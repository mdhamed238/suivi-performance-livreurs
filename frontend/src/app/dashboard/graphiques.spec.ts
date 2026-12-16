import { DashboardRow, EvolutionJour } from '../api/models';
import { Chart } from 'chart.js';
import { COULEURS, configDnr, configEcart, configEvolution, formatPoints, lignesReferencePlugin } from './graphiques';

const OBJECTIFS = { tauxLivraisonMin: 0.98, tauxPhotosMin: 0.95, dnrSeuil: 2 };

function jour(j: Partial<EvolutionJour>): EvolutionJour {
  return {
    date: '2026-12-01', tournees: 1, colisPrevus: 100, colisLivres: 100, tauxLivraison: 1,
    nbDnr: 0, photosConformes: 100, tauxPhotos: 1, ...j,
  };
}

function row(r: Partial<DashboardRow>): DashboardRow {
  return {
    livreurId: 1, nom: 'X', actif: true, joursTravailles: 10, colisPrevus: 100, colisLivres: 100,
    tauxLivraison: 1, nbDnr: 0, photosConformes: 100, tauxPhotos: 1,
    alerteLivraison: false, alertePhotos: false, alerteDnr: false, sousObjectif: false, ...r,
  };
}

describe('configEvolution', () => {
  const jours = [
    jour({ date: '2026-12-01', tauxLivraison: 0.965, tauxPhotos: 0.9 }),
    jour({ date: '2026-12-02', tournees: 0, tauxLivraison: null, tauxPhotos: null }),
  ];
  const config = configEvolution(jours, OBJECTIFS);

  it('trace les deux taux en pourcentage, jour par jour, avec des trous les jours indéterminés', () => {
    expect(config.data.labels).toEqual(['01/12', '02/12']);
    expect(config.data.datasets[0].label).toBe('Taux de livraison');
    expect(config.data.datasets[0].data).toEqual([96.5, null]);
    expect(config.data.datasets[1].label).toBe('Taux de photos conformes');
    expect(config.data.datasets[1].data).toEqual([90, null]);
  });

  it('utilise les deux premières couleurs de la palette', () => {
    expect(config.data.datasets[0].borderColor).toBe(COULEURS.serie1);
    expect(config.data.datasets[1].borderColor).toBe(COULEURS.serie2);
  });

  it('ajoute les lignes de seuil issues des objectifs', () => {
    expect(config.options?.plugins?.lignesReference?.lignes).toEqual([
      { axe: 'y', valeur: 98, libelle: 'Objectif livraison 98 %' },
      { axe: 'y', valeur: 95, libelle: 'Objectif photos 95 %' },
    ]);
  });

  it("borne l'axe à 100 % et descend sous la plus petite valeur et sous les seuils", () => {
    const y = config.options?.scales?.['y'];
    expect(y?.max).toBe(100);
    expect(y?.min).toBeLessThanOrEqual(90);
    expect(y?.min).toBeGreaterThanOrEqual(0);
  });
});

describe('configEcart', () => {
  const rows = [
    row({ nom: 'Bruno', tauxLivraison: 0.9636, tauxPhotos: 1 }),
    row({ nom: 'Alice', tauxLivraison: 1, tauxPhotos: 0.9 }),
    row({ nom: 'Karim', tauxLivraison: null, tauxPhotos: null }),
  ];

  it("donne l'écart à l'objectif de livraison en points, en rouge sous l'objectif", () => {
    const config = configEcart(rows, OBJECTIFS, 'livraison');
    expect(config.data.labels).toEqual(['Bruno', 'Alice', 'Karim']);
    const data = config.data.datasets[0].data as (number | null)[];
    expect(data[0]).toBeCloseTo(-1.64, 10);
    expect(data[1]).toBeCloseTo(2, 10);
    expect(data[2]).toBeNull();
    expect(config.data.datasets[0].backgroundColor).toEqual([COULEURS.sousObjectif, COULEURS.serie1, COULEURS.serie1]);
    expect(config.options?.indexAxis).toBe('y');
  });

  it("donne l'écart à l'objectif de photos", () => {
    const data = configEcart(rows, OBJECTIFS, 'photos').data.datasets[0].data as (number | null)[];
    expect(data[0]).toBeCloseTo(5, 10);
    expect(data[1]).toBeCloseTo(-5, 10);
  });
});

describe('configDnr', () => {
  it('trace les DNR par livreur avec le seuil', () => {
    const config = configDnr([row({ nom: 'Alice', nbDnr: 0 }), row({ nom: 'David', nbDnr: 2 })], OBJECTIFS);
    expect(config.data.datasets[0].data).toEqual([0, 2]);
    expect(config.data.datasets[0].backgroundColor).toEqual([COULEURS.serie1, COULEURS.sousObjectif]);
    expect(config.options?.plugins?.lignesReference?.lignes).toEqual([{ axe: 'x', valeur: 2, libelle: 'Seuil 2 DNR' }]);
  });
});

describe('formatPoints', () => {
  it('affiche un écart signé en points, sans jamais arrondir un écart négatif à zéro', () => {
    expect(formatPoints(-1.64)).toBe('−1,64 pt');
    expect(formatPoints(-0.004)).toBe('−0,01 pt');
    expect(formatPoints(1.5)).toBe('+1,50 pt');
    expect(formatPoints(3)).toBe('+3,00 pts');
    expect(formatPoints(0)).toBe('+0,00 pt');
  });
});

describe('lignesReferencePlugin', () => {
  it('pose le libellé au-dessus de la ligne horizontale, sur un fond blanc', () => {
    const appels: string[] = [];
    let baseline = '';
    const ctx = {
      save: () => undefined, restore: () => undefined, beginPath: () => undefined,
      moveTo: () => undefined, lineTo: () => undefined, stroke: () => undefined, setLineDash: () => undefined,
      measureText: (t: string) => ({ width: t.length * 6 }),
      fillRect: (_x: number, y: number, _w: number, h: number) => appels.push(`rect ${y} ${y + h}`),
      fillText: (_t: string, _x: number, y: number) => appels.push(`text ${y} ${baseline}`),
      set textBaseline(v: string) { baseline = v; },
    } as unknown as CanvasRenderingContext2D;
    const chart = {
      ctx,
      chartArea: { left: 0, right: 500, top: 0, bottom: 300 },
      scales: { y: { getPixelForValue: () => 100 } },
    } as unknown as Chart;
    lignesReferencePlugin.beforeDatasetsDraw!(chart, {} as never, { lignes: [{ axe: 'y', valeur: 98, libelle: 'Objectif' }] });
    const [fond, texte] = appels;
    expect(texte).toMatch(/^text \d+(\.\d+)? bottom$/);
    const yTexte = Number(texte.split(' ')[1]);
    expect(yTexte).toBeLessThan(100);
    const [, haut, bas] = fond.split(' ').map(Number);
    expect(bas).toBeLessThanOrEqual(100);
    expect(haut).toBeLessThan(yTexte - 10);
  });
});
