import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TourneesComponent } from './tournees.component';

describe('TourneesComponent', () => {
  let fixture: ComponentFixture<TourneesComponent>;
  let http: HttpTestingController;
  const page = () => fixture.nativeElement as HTMLElement;
  const bouton = () => page().querySelector('form.filtres button[type=submit]') as HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TourneesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(TourneesComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/livreurs').flush([]);
  });

  afterEach(() => http.verify());

  it('indique le chargement puis affiche les dates au format français', () => {
    expect(bouton().disabled).toBe(true);
    expect(page().querySelector('.chargement')).not.toBeNull();
    http.expectOne('/api/tournees').flush([
      { id: 1, livreurId: 1, livreurNom: 'Alice', dateTournee: '2026-12-04', colisPrevus: 10, colisLivres: 10,
        dnr: 0, photosConformes: 10, tauxLivraison: 1, tauxPhotos: 1 },
    ]);
    fixture.detectChanges();
    expect(bouton().disabled).toBe(false);
    expect(page().querySelector('tbody tr td')?.textContent).toBe('04/12/2026');
    expect(page().textContent).toContain('1 tournée');
  });
});
