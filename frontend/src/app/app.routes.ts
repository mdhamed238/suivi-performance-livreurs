import { Routes } from '@angular/router';
import { TourneesComponent } from './tournees/tournees.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tournees' },
  { path: 'tournees', component: TourneesComponent, title: 'Tournées' },
];
