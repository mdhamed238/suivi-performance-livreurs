import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { SaisieComponent } from './saisie/saisie.component';
import { TourneesComponent } from './tournees/tournees.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardComponent, title: 'Tableau de bord' },
  { path: 'saisie', component: SaisieComponent, title: 'Saisie' },
  { path: 'tournees', component: TourneesComponent, title: 'Tournées' },
  { path: '**', redirectTo: 'dashboard' },
];
