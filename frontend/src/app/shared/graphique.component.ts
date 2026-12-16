import { Component, DestroyRef, effect, ElementRef, inject, input, viewChild } from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

// Seuls les éléments utilisés sont enregistrés, pour limiter la taille du bundle.
Chart.register(LineController, LineElement, PointElement, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
Chart.defaults.font.family = 'system-ui, sans-serif';
Chart.defaults.color = '#666666';

/** Enveloppe minimale de Chart.js : redessine le graphique à chaque changement de configuration. */
@Component({
  selector: 'app-graphique',
  template: `
    <div class="graphique" [style.height.px]="hauteur()">
      <canvas #canvas role="img" [attr.aria-label]="titre()"></canvas>
    </div>
  `,
})
export class GraphiqueComponent {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly config = input.required<ChartConfiguration<any>>();
  readonly titre = input.required<string>();
  readonly hauteur = input(280);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart;

  constructor() {
    effect(() => {
      const config = this.config();
      this.chart?.destroy();
      this.chart = undefined;
      const ctx = this.canvas().nativeElement.getContext('2d');
      if (ctx) {
        this.chart = new Chart(ctx, config);
      }
    });
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }
}
