import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { moisPrecedent, todayParis } from '../shared/dates';
import { StatsComponent } from './stats.component';

describe('StatsComponent', () => {
  let fixture: ComponentFixture<StatsComponent>;
  let http: HttpTestingController;
  const { from, to } = moisPrecedent(todayParis());
  const page = () => fixture.nativeElement as HTMLElement;
  const lignes = (section: string) => Array.from(page().querySelectorAll(`section.${section} tbody tr`));

  function repondre(f: string, t: string, min = 3) {
    http.expectOne(`/api/stats/taux-livraison?from=${f}&to=${t}`).flush([
      { livreurId: 1, nom: 'Alice', tournees: 2, colisPrevus: 150, colisLivres: 146, tauxLivraison: 0.973333 },
      { livreurId: 2, nom: 'Bruno', tournees: 1, colisPrevus: 0, colisLivres: 0, tauxLivraison: null },
    ]);
    http.expectOne(`/api/stats/dnr?from=${f}&to=${t}&min=${min}`).flush([
      { livreurId: 1, nom: 'Alice', tournees: 2, nbDnr: 3 },
    ]);
    http.expectOne(`/api/stats/sans-tournee?from=${f}&to=${t}`).flush([
      { id: 4, nom: 'Zoé', dateEntree: '2020-01-01', actif: true },
      { id: 5, nom: 'Hugo', dateEntree: '2099-01-01', actif: true },
    ]);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(StatsComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    repondre(from, to);
  });

  afterEach(() => http.verify());

  it('propose par défaut le mois précédent et un seuil de 3 DNR', () => {
    expect(fixture.componentInstance.filtres.getRawValue()).toEqual({ from, to, dnrMin: 3 });
  });

  it('affiche le taux de livraison de chaque livreur avec ses totaux', () => {
    expect(lignes('taux').length).toBe(2);
    expect(lignes('taux')[0].textContent).toContain('Alice');
    expect(lignes('taux')[0].textContent).toContain('146 / 150');
    expect(lignes('taux')[0].textContent).toContain('97,33 %');
    expect(lignes('taux')[1].textContent).toContain('indéterminé');
  });

  it('liste les livreurs ayant atteint le seuil de DNR', () => {
    expect(page().querySelector('section.dnr h2')?.textContent).toContain('au moins 3 DNR');
    expect(lignes('dnr')[0].textContent).toContain('Alice');
    expect(lignes('dnr')[0].textContent).toContain('3');
  });

  it('liste les livreurs actifs sans tournée et signale ceux entrés après la période', () => {
    expect(lignes('sans-tournee').length).toBe(2);
    expect(lignes('sans-tournee')[0].textContent).not.toContain('entré après la période');
    expect(lignes('sans-tournee')[1].textContent).toContain('01/01/2099 (entré après la période)');
  });

  it('recharge les trois statistiques sur la période et le seuil choisis', () => {
    fixture.componentInstance.filtres.setValue({ from: '2026-12-01', to: '2026-12-07', dnrMin: 1 });
    fixture.componentInstance.charger();
    repondre('2026-12-01', '2026-12-07', 1);
    expect(page().querySelector('section.dnr h2')?.textContent).toContain('au moins 1 DNR');
  });

  it('affiche un message quand une liste est vide', () => {
    fixture.componentInstance.charger();
    http.expectOne(`/api/stats/taux-livraison?from=${from}&to=${to}`).flush([]);
    http.expectOne(`/api/stats/dnr?from=${from}&to=${to}&min=3`).flush([]);
    http.expectOne(`/api/stats/sans-tournee?from=${from}&to=${to}`).flush([]);
    fixture.detectChanges();
    expect(page().querySelector('section.taux')?.textContent).toContain('Aucune tournée sur cette période');
    expect(page().querySelector('section.dnr')?.textContent).toContain('Aucun livreur');
    expect(page().querySelector('section.sans-tournee')?.textContent).toContain('Tous les livreurs actifs ont effectué au moins une tournée');
  });

  it('refuse un seuil inférieur à 1 sans appeler le serveur', () => {
    fixture.componentInstance.filtres.controls.dnrMin.setValue(0);
    fixture.componentInstance.charger();
    fixture.detectChanges();
    expect(page().textContent).toContain('Le seuil de DNR doit être un entier supérieur ou égal à 1');
  });

  it("affiche l'erreur du serveur", () => {
    fixture.componentInstance.filtres.setValue({ from: '2026-11-30', to: '2026-11-01', dnrMin: 3 });
    fixture.componentInstance.charger();
    const erreur = { status: 400, errors: { from: 'La date de début doit être antérieure ou égale à la date de fin' } };
    http.expectOne('/api/stats/taux-livraison?from=2026-11-30&to=2026-11-01').flush(erreur, { status: 400, statusText: 'Bad Request' });
    http.match(() => true).forEach(r => expect(r.cancelled).toBe(true));
    fixture.detectChanges();
    expect(page().textContent).toContain('La date de début doit être antérieure');
    expect(page().querySelector('section.taux')).toBeNull();
  });

  it('applique un raccourci de période et recharge', () => {
    const bouton = Array.from(page().querySelectorAll('.raccourcis button'))
      .find(b => b.textContent?.trim() === 'Mois en cours') as HTMLButtonElement;
    bouton.click();
    const debut = todayParis().slice(0, 8) + '01';
    repondre(debut, todayParis());
    expect(fixture.componentInstance.filtres.getRawValue().from).toBe(debut);
  });

  it('désactive le bouton pendant le chargement', () => {
    fixture.componentInstance.charger();
    fixture.detectChanges();
    expect((page().querySelector('form.filtres button[type=submit]') as HTMLButtonElement).disabled).toBe(true);
    repondre(from, to);
    expect((page().querySelector('form.filtres button[type=submit]') as HTMLButtonElement).disabled).toBe(false);
  });
});
