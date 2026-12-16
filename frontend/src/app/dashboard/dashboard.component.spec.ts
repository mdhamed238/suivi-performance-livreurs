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
  const prevFrom = addDays(today, -59);
  const prevTo = addDays(today, -30);

  const page = () => fixture.nativeElement as HTMLElement;
  const lignes = () => Array.from(page().querySelectorAll('table.livreurs tbody tr'));

  beforeEach(async () => {
    // jsdom n'a pas de canvas : on neutralise le contexte 2D, les graphiques ne sont alors pas dessinés.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/livreurs').flush([]);
    http.expectOne('/api/dashboard/objectifs').flush({ tauxLivraisonMin: 0.98, tauxPhotosMin: 0.95, dnrSeuil: 2 });
    http.expectOne(`/api/dashboard?from=${from}&to=${today}`).flush([
      row({ livreurId: 1, nom: 'Bruno', colisPrevus: 100, colisLivres: 96, tauxLivraison: 0.96, photosConformes: 96, tauxPhotos: 1, alerteLivraison: true, sousObjectif: true }),
      row({ livreurId: 2, nom: 'David', nbDnr: 2, alerteDnr: true, sousObjectif: true }),
      row({ livreurId: 3, nom: 'Karim', joursTravailles: 0, colisPrevus: 0, colisLivres: 0, photosConformes: 0, tauxLivraison: null, tauxPhotos: null }),
    ]);
    http.expectOne(`/api/dashboard?from=${prevFrom}&to=${prevTo}`).flush([
      row({ livreurId: 1, nom: 'Bruno', tauxLivraison: 0.995 }),
      row({ livreurId: 2, nom: 'David', nbDnr: 0 }),
    ]);
    http.expectOne(`/api/dashboard/evolution?from=${from}&to=${today}`).flush([
      { date: today, tournees: 3, colisPrevus: 300, colisLivres: 296, tauxLivraison: 0.9867, nbDnr: 0, photosConformes: 296, tauxPhotos: 1 },
    ]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('propose par défaut les 30 derniers jours', () => {
    const v = fixture.componentInstance.filtres.getRawValue();
    expect(v.from).toBe(from);
    expect(v.to).toBe(today);
  });

  it('affiche la synthèse de la période', () => {
    const synthese = page().querySelector('.synthese')?.textContent ?? '';
    expect(synthese).toContain('2 / 3');
    expect(synthese).toContain('Livreurs sous objectif');
    expect(synthese).toContain('98,00 %');
  });

  it('affiche les objectifs renvoyés par le serveur', () => {
    expect(page().querySelector('.legende')?.textContent).toContain('≥ 98,00 %');
    expect(page().querySelector('.legende')?.textContent).toContain('moins de 2 DNR');
  });

  it('met en évidence les livreurs sous objectif', () => {
    expect(lignes()[0].classList).toContain('sous-objectif');
    expect(lignes()[2].classList).not.toContain('sous-objectif');
    expect(lignes()[0].textContent).toContain('Sous objectif');
  });

  it("marque l'indicateur en défaut", () => {
    expect(lignes()[1].querySelector('td.dnr')?.classList).toContain('alerte');
    expect(lignes()[1].querySelector('td.taux-livraison')?.classList).not.toContain('alerte');
  });

  it('compare chaque livreur à la période précédente', () => {
    expect(lignes()[0].querySelector('td.evol-livraison')?.textContent).toContain('↓ 3,50 pts');
    expect(lignes()[1].querySelector('td.evol-dnr')?.textContent).toContain('+2');
    expect(lignes()[2].querySelector('td.evol-livraison')?.textContent).toContain('—');
  });

  it("indique ce qu'il manque pour atteindre l'objectif", () => {
    expect(lignes()[0].querySelector('td.a-rattraper')?.textContent).toContain('2 colis livrés');
    expect(lignes()[2].querySelector('td.a-rattraper')?.textContent?.trim()).toBe('');
  });

  it('affiche indéterminé pour un taux non calculable', () => {
    expect(lignes()[2].textContent).toContain('indéterminé');
  });

  it('masque les anciens résultats quand la période saisie est invalide', () => {
    fixture.componentInstance.filtres.controls.from.setValue('');
    fixture.componentInstance.charger();
    fixture.detectChanges();
    expect(lignes().length).toBe(0);
    expect(page().querySelector('.synthese')).toBeNull();
    expect(page().textContent).toContain('Choisir une date de début et une date de fin');
  });

  it("affiche l'erreur du serveur", () => {
    fixture.componentInstance.charger();
    http.expectOne(`/api/dashboard?from=${from}&to=${today}`).flush(
      { status: 400, errors: { from: 'La date de début doit être antérieure ou égale à la date de fin' } },
      { status: 400, statusText: 'Bad Request' },
    );
    // La requête de comparaison est annulée dès que la requête principale échoue.
    expect(http.expectOne(`/api/dashboard?from=${prevFrom}&to=${prevTo}`).cancelled).toBe(true);
    expect(http.expectOne(`/api/dashboard/evolution?from=${from}&to=${today}`).cancelled).toBe(true);
    fixture.detectChanges();
    expect(page().textContent).toContain('La date de début doit être antérieure');
  });

  it("affiche le graphique d'évolution et les trois graphiques de comparaison", () => {
    const graphiques = Array.from(page().querySelectorAll('app-graphique canvas')).map(c => c.getAttribute('aria-label'));
    expect(graphiques).toEqual([
      "Évolution quotidienne des taux de livraison et de photos conformes",
      "Écart de chaque livreur à l'objectif de livraison",
      "Écart de chaque livreur à l'objectif de photos conformes",
      'Nombre de DNR par livreur',
    ]);
  });

  it("reste utilisable si l'évolution quotidienne est refusée", () => {
    fixture.componentInstance.charger();
    http.expectOne(`/api/dashboard?from=${from}&to=${today}`).flush([row({ livreurId: 1, nom: 'Alice' })]);
    http.expectOne(`/api/dashboard?from=${prevFrom}&to=${prevTo}`).flush([]);
    http.expectOne(`/api/dashboard/evolution?from=${from}&to=${today}`).flush(
      { status: 400, errors: { from: "Période limitée à 366 jours pour l'évolution" } },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(lignes().length).toBe(1);
    expect(page().textContent).toContain("Période limitée à 366 jours pour l'évolution");
  });

  it('applique un raccourci de période et recharge', () => {
    const bouton = Array.from(page().querySelectorAll('.raccourcis button'))
      .find(b => b.textContent?.trim() === '7 derniers jours') as HTMLButtonElement;
    bouton.click();
    const debut = addDays(today, -6);
    expect(fixture.componentInstance.filtres.getRawValue().from).toBe(debut);
    http.expectOne(`/api/dashboard?from=${debut}&to=${today}`).flush([]);
    http.expectOne(`/api/dashboard?from=${addDays(today, -13)}&to=${addDays(today, -7)}`).flush([]);
    http.expectOne(`/api/dashboard/evolution?from=${debut}&to=${today}`).flush([]);
  });

  it('indique le chargement et désactive le bouton pendant la requête', () => {
    fixture.componentInstance.charger();
    fixture.detectChanges();
    const bouton = page().querySelector('form.filtres button[type=submit]') as HTMLButtonElement;
    expect(bouton.disabled).toBe(true);
    expect(page().querySelector('.chargement')?.textContent).toContain('Chargement');
    http.expectOne(`/api/dashboard?from=${from}&to=${today}`).flush([]);
    http.expectOne(`/api/dashboard?from=${prevFrom}&to=${prevTo}`).flush([]);
    http.expectOne(`/api/dashboard/evolution?from=${from}&to=${today}`).flush([]);
    fixture.detectChanges();
    expect(bouton.disabled).toBe(false);
    expect(page().querySelector('.chargement')).toBeNull();
  });

  it('affiche la période de comparaison au format français', () => {
    const [a, m, j] = prevFrom.split('-');
    expect(page().textContent).toContain(`du ${j}/${m}/${a}`);
  });
});
