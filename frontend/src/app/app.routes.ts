import { Routes } from '@angular/router';
import { SaisieComponent } from './saisie/saisie.component';
import { TourneesComponent } from './tournees/tournees.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tournees' },
  { path: 'saisie', component: SaisieComponent, title: 'Saisie' },
  { path: 'tournees', component: TourneesComponent, title: 'Tournées' },
];
