import { Chart, ChartConfiguration, ChartType, Plugin } from 'chart.js';
import { DashboardRow, EvolutionJour, Objectifs } from '../api/models';
import { TauxPipe } from '../shared/taux.pipe';

/** Palette sobre : deux couleurs de série validées (daltonisme), un rouge réservé au « sous objectif ». */
export const COULEURS = {
  serie1: '#257de0',
  serie2: '#f47230',
  sousObjectif: '#dc3c3d',
  reference: '#666666',
  grille: '#e6e6e6',
};

export interface LigneReference {
  axe: 'x' | 'y';
  valeur: number;
  libelle: string;
}

declare module 'chart.js' {
  interface PluginOptionsByType<TType extends ChartType> {
    lignesReference?: { lignes: LigneReference[] };
  }
}

/** Trace les seuils (objectifs) en tirets gris avec leur libellé, sous les données pour ne jamais les masquer. */
export const lignesReferencePlugin: Plugin = {
  id: 'lignesReference',
  beforeDatasetsDraw(chart: Chart, _args, options: { lignes?: LigneReference[] }) {
    const { ctx, chartArea } = chart;
    for (const ligne of options.lignes ?? []) {
      const scale = chart.scales[ligne.axe];
      if (!scale) continue;
      const pos = scale.getPixelForValue(ligne.valeur);
      ctx.save();
      ctx.strokeStyle = COULEURS.reference;
      ctx.fillStyle = COULEURS.reference;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.font = '12px system-ui, sans-serif';
      ctx.beginPath();
      if (ligne.axe === 'y') {
        ctx.moveTo(chartArea.left, pos);
        ctx.lineTo(chartArea.right, pos);
        ctx.stroke();
        // Libellé au-dessus de la ligne, sur fond blanc pour rester lisible par-dessus les courbes.
        const largeur = ctx.measureText(ligne.libelle).width;
        const x = chartArea.right - 4;
        const y = pos - 4;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - largeur - 3, y - 15, largeur + 6, 15);
        ctx.fillStyle = COULEURS.reference;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(ligne.libelle, x, y);
      } else {
        ctx.moveTo(pos, chartArea.top);
        ctx.lineTo(pos, chartArea.bottom);
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillText(ligne.libelle, pos + 4, chartArea.top + 12);
      }
      ctx.restore();
    }
  },
};

const tauxPipe = new TauxPipe();
const pourcent = (ratio: number) => `${(ratio * 100).toLocaleString('fr-FR')} %`;
const enPourcent = (ratio: number | null) => (ratio === null ? null : ratio * 100);

/** Écart signé en points ; arrondi vers le bas pour qu'un écart négatif ne s'affiche jamais « 0,00 ». */
export function formatPoints(points: number): string {
  const arrondi = Math.floor(points * 100 + 1e-9) / 100;
  const signe = arrondi < 0 ? '−' : '+';
  const unite = Math.abs(arrondi) >= 2 ? 'pts' : 'pt';
  return `${signe}${Math.abs(arrondi).toFixed(2).replace('.', ',')} ${unite}`;
}

const axeRecessif = { grid: { color: COULEURS.grille }, border: { display: false } };

/** Courbes quotidiennes des taux de livraison et de photos conformes, avec les seuils. */
export function configEvolution(jours: EvolutionJour[], o: Objectifs): ChartConfiguration<'line'> {
  const livraison = jours.map(j => enPourcent(j.tauxLivraison));
  const photos = jours.map(j => enPourcent(j.tauxPhotos));
  const valeurs = [...livraison, ...photos].filter((v): v is number => v !== null);
  const plusBas = Math.min(o.tauxLivraisonMin * 100, o.tauxPhotosMin * 100, ...valeurs);
  const serie = (label: string, data: (number | null)[], couleur: string) => ({
    label,
    data,
    borderColor: couleur,
    backgroundColor: couleur,
    borderWidth: 2,
    pointRadius: 0,
    pointHoverRadius: 4,
    spanGaps: false,
  });
  return {
    type: 'line',
    data: {
      labels: jours.map(j => `${j.date.slice(8, 10)}/${j.date.slice(5, 7)}`),
      datasets: [serie('Taux de livraison', livraison, COULEURS.serie1), serie('Taux de photos conformes', photos, COULEURS.serie2)],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { ...axeRecessif, grid: { display: false } },
        y: {
          ...axeRecessif,
          min: Math.max(0, Math.floor(plusBas) - 2),
          max: 100,
          ticks: { callback: v => `${v} %` },
        },
      },
      plugins: {
        legend: { position: 'top', align: 'start' },
        tooltip: {
          callbacks: {
            label: c => `${c.dataset.label} : ${c.parsed.y === null ? 'indéterminé' : tauxPipe.transform(c.parsed.y / 100)}`,
          },
        },
        lignesReference: {
          lignes: [
            { axe: 'y', valeur: o.tauxLivraisonMin * 100, libelle: `Objectif livraison ${pourcent(o.tauxLivraisonMin)}` },
            { axe: 'y', valeur: o.tauxPhotosMin * 100, libelle: `Objectif photos ${pourcent(o.tauxPhotosMin)}` },
          ],
        },
      },
    },
    plugins: [lignesReferencePlugin],
  };
}

const barresHorizontales = {
  indexAxis: 'y' as const,
  responsive: true,
  maintainAspectRatio: false,
};

const barre = {
  maxBarThickness: 18,
  borderRadius: 4,
  borderSkipped: false as const,
};

/** Écart de chaque livreur à l'objectif (en points) : barres à gauche du zéro = sous l'objectif. */
export function configEcart(rows: DashboardRow[], o: Objectifs, mesure: 'livraison' | 'photos'): ChartConfiguration<'bar'> {
  const objectif = mesure === 'livraison' ? o.tauxLivraisonMin : o.tauxPhotosMin;
  const taux = rows.map(r => (mesure === 'livraison' ? r.tauxLivraison : r.tauxPhotos));
  const ecarts = taux.map(t => (t === null ? null : (t - objectif) * 100));
  return {
    type: 'bar',
    data: {
      labels: rows.map(r => r.nom),
      datasets: [{
        label: `Écart à l'objectif (${pourcent(objectif)})`,
        data: ecarts,
        backgroundColor: ecarts.map(e => (e !== null && e < 0 ? COULEURS.sousObjectif : COULEURS.serie1)),
        ...barre,
      }],
    },
    options: {
      ...barresHorizontales,
      scales: {
        x: { ...axeRecessif, ticks: { callback: v => `${v} pt` } },
        y: { ...axeRecessif, grid: { display: false } },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: c => {
              const t = taux[c.dataIndex];
              const ecart = c.parsed.x;
              if (t === null || ecart === null) return 'indéterminé';
              const statut = ecart < 0 ? 'sous l\'objectif' : 'objectif atteint';
              return `${formatPoints(ecart)} (${tauxPipe.transform(t)}, ${statut})`;
            },
          },
        },
      },
    },
  };
}

/** Nombre de DNR par livreur, avec le seuil d'alerte. */
export function configDnr(rows: DashboardRow[], o: Objectifs): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: {
      labels: rows.map(r => r.nom),
      datasets: [{
        label: 'DNR',
        data: rows.map(r => r.nbDnr),
        backgroundColor: rows.map(r => (r.nbDnr >= o.dnrSeuil ? COULEURS.sousObjectif : COULEURS.serie1)),
        ...barre,
      }],
    },
    options: {
      ...barresHorizontales,
      scales: {
        x: { ...axeRecessif, beginAtZero: true, suggestedMax: o.dnrSeuil + 1, ticks: { precision: 0 } },
        y: { ...axeRecessif, grid: { display: false } },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: c => `${c.parsed.x ?? 0} DNR${(c.parsed.x ?? 0) >= o.dnrSeuil ? ' (seuil atteint)' : ''}` },
        },
        lignesReference: { lignes: [{ axe: 'x', valeur: o.dnrSeuil, libelle: `Seuil ${o.dnrSeuil} DNR` }] },
      },
    },
    plugins: [lignesReferencePlugin],
  };
}
