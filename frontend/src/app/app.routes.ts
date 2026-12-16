import { Routes } from '@angular/router';
import { SaisieComponent } from './saisie/saisie.component';
import { TourneesComponent } from './tournees/tournees.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  // Chargé à la demande : Chart.js n'alourdit pas le bundle initial.
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
    title: 'Tableau de bord',
  },
  { path: 'stats', loadComponent: () => import('./stats/stats.component').then(m => m.StatsComponent), title: 'Statistiques' },
  { path: 'saisie', component: SaisieComponent, title: 'Saisie' },
  { path: 'tournees', component: TourneesComponent, title: 'Tournées' },
  { path: '**', redirectTo: 'dashboard' },
];
