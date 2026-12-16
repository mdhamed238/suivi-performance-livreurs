import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardRow } from '../api/models';
import { addDays, todayParis } from '../shared/dates';
import { DashboardComponent } from './dashboard.component';

function row(r: Partial<DashboardRow>): DashboardRow {
  return {
    livreurId: 1, nom: 'X', actif: true, joursTravailles: 10, colisPrevus: 100, colisLivres: 100,
    tauxLivraison: 1, nbDnr: 0, photosConformes: 100, tauxPhotos: 1,
    alerteLivraison: false, alertePhotos: false, alerteDnr: false, sousObjectif: false, ...r,
  };
}

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let http: HttpTestingController;
  const today = todayParis();
  const from = addDays(today, -29);

  const lignes = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/livreurs').flush([]);
    http.expectOne(`/api/dashboard?from=${from}&to=${today}`).flush([
      row({ livreurId: 1, nom: 'David', nbDnr: 2, alerteDnr: true, sousObjectif: true }),
      row({ livreurId: 2, nom: 'Zoe', joursTravailles: 0, tauxLivraison: null, tauxPhotos: null }),
    ]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('propose par défaut les 30 derniers jours', () => {
    const v = fixture.componentInstance.filtres.getRawValue();
    expect(v.from).toBe(from);
    expect(v.to).toBe(today);
  });

  it('met en évidence les livreurs sous objectif', () => {
    expect(lignes()[0].classList).toContain('sous-objectif');
    expect(lignes()[1].classList).not.toContain('sous-objectif');
    expect(lignes()[0].textContent).toContain('Sous objectif');
  });

  it("marque l'indicateur en défaut", () => {
    const dnr = lignes()[0].querySelector('td.dnr');
    expect(dnr?.classList).toContain('alerte');
    expect(lignes()[0].querySelector('td.taux-livraison')?.classList).not.toContain('alerte');
  });

  it('affiche indéterminé pour un taux non calculable', () => {
    expect(lignes()[1].textContent).toContain('indéterminé');
  });

  it('masque les anciens résultats quand la période saisie est invalide', () => {
    fixture.componentInstance.filtres.controls.from.setValue('');
    fixture.componentInstance.charger();
    fixture.detectChanges();
    expect(lignes().length).toBe(0);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Choisir une date de début et une date de fin');
  });

  it("affiche l'erreur du serveur", () => {
    fixture.componentInstance.charger();
    http.expectOne(r => r.url === '/api/dashboard').flush(
      { status: 400, errors: { from: 'La date de début doit être antérieure ou égale à la date de fin' } },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La date de début doit être antérieure');
  });
});
