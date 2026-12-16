import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateTournee, CumulDnr, DashboardRow, EvolutionJour, Livreur, Objectifs, TauxLivreur, Tournee } from './models';

type Params = Record<string, string | number | boolean | null | undefined>;

/** Construit les paramètres de requête en ignorant les valeurs vides. */
function toParams(p: Params): HttpParams {
  let params = new HttpParams();
  for (const [k, v] of Object.entries(p)) {
    if (v !== null && v !== undefined && v !== '') {
      params = params.set(k, String(v));
    }
  }
  return params;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getLivreurs(actif?: boolean): Observable<Livreur[]> {
    return this.http.get<Livreur[]>('/api/livreurs', { params: toParams({ actif }) });
  }

  getTournees(f: { livreurId?: number | null; from?: string | null; to?: string | null }): Observable<Tournee[]> {
    return this.http.get<Tournee[]>('/api/tournees', { params: toParams(f) });
  }

  createTournee(body: CreateTournee): Observable<Tournee> {
    return this.http.post<Tournee>('/api/tournees', body);
  }

  getDashboard(f: { from: string; to: string; livreurId?: number | null }): Observable<DashboardRow[]> {
    return this.http.get<DashboardRow[]>('/api/dashboard', { params: toParams(f) });
  }

  getEvolution(f: { from: string; to: string; livreurId?: number | null }): Observable<EvolutionJour[]> {
    return this.http.get<EvolutionJour[]>('/api/dashboard/evolution', { params: toParams(f) });
  }

  getObjectifs(): Observable<Objectifs> {
    return this.http.get<Objectifs>('/api/dashboard/objectifs');
  }

  getStatsTaux(p: { from: string; to: string }): Observable<TauxLivreur[]> {
    return this.http.get<TauxLivreur[]>('/api/stats/taux-livraison', { params: toParams(p) });
  }

  getStatsDnr(p: { from: string; to: string; min: number }): Observable<CumulDnr[]> {
    return this.http.get<CumulDnr[]>('/api/stats/dnr', { params: toParams(p) });
  }

  getStatsSansTournee(p: { from: string; to: string }): Observable<Livreur[]> {
    return this.http.get<Livreur[]>('/api/stats/sans-tournee', { params: toParams(p) });
  }
}
