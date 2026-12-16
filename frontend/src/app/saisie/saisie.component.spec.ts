import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SaisieComponent } from './saisie.component';

describe('SaisieComponent', () => {
  let fixture: ComponentFixture<SaisieComponent>;
  let http: HttpTestingController;

  const texte = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  function remplir(valeurs: Record<string, number>) {
    fixture.componentInstance.form.patchValue({ livreurId: 1, dateTournee: '2026-12-15', ...valeurs });
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaisieComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(SaisieComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/livreurs?actif=true').flush([{ id: 1, nom: 'Alice', dateEntree: '2020-01-01', actif: true }]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it("n'envoie rien et signale les champs vides", () => {
    fixture.componentInstance.enregistrer();
    fixture.detectChanges();
    expect(texte()).toContain('Champ obligatoire');
    http.expectNone('/api/tournees');
  });

  it('bloque des livrés supérieurs aux prévus', () => {
    remplir({ colisPrevus: 10, colisLivres: 11, dnr: 0, photosConformes: 0 });
    fixture.componentInstance.enregistrer();
    fixture.detectChanges();
    expect(texte()).toContain('Ne peut pas dépasser les colis prévus');
    http.expectNone('/api/tournees');
  });

  it('affiche les erreurs de champ renvoyées par le serveur', () => {
    remplir({ colisPrevus: 10, colisLivres: 10, dnr: 0, photosConformes: 10 });
    fixture.componentInstance.enregistrer();
    http.expectOne('/api/tournees').flush(
      { status: 400, errors: { dateTournee: 'La date ne peut pas être dans le futur' } },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(texte()).toContain('La date ne peut pas être dans le futur');
  });

  it("efface l'erreur du serveur quand le champ est corrigé", () => {
    remplir({ colisPrevus: 10, colisLivres: 10, dnr: 0, photosConformes: 10 });
    fixture.componentInstance.enregistrer();
    http.expectOne('/api/tournees').flush(
      { status: 400, errors: { dateTournee: 'La date ne peut pas être dans le futur' } },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.componentInstance.form.controls.dateTournee.setValue('2026-12-01');
    fixture.detectChanges();
    expect(texte()).not.toContain('La date ne peut pas être dans le futur');
  });

  it('affiche le conflit en cas de doublon', () => {
    remplir({ colisPrevus: 10, colisLivres: 10, dnr: 0, photosConformes: 10 });
    fixture.componentInstance.enregistrer();
    http.expectOne('/api/tournees').flush(
      { status: 409, detail: 'Une tournée existe déjà pour ce livreur à cette date' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(texte()).toContain('Une tournée existe déjà pour ce livreur à cette date');
  });

  it('confirme et vide les compteurs après enregistrement', () => {
    remplir({ colisPrevus: 10, colisLivres: 10, dnr: 0, photosConformes: 10 });
    fixture.componentInstance.enregistrer();
    const req = http.expectOne('/api/tournees');
    expect(req.request.body).toEqual({ livreurId: 1, dateTournee: '2026-12-15', colisPrevus: 10, colisLivres: 10, dnr: 0, photosConformes: 10 });
    req.flush({ id: 9, livreurId: 1, livreurNom: 'Alice', dateTournee: '2026-12-15' });
    fixture.detectChanges();
    expect(texte()).toContain('Tournée enregistrée');
    expect((fixture.nativeElement as HTMLElement).querySelector('p.succes')?.textContent)
      .toContain('Tournée enregistrée (Alice, 15/12/2026)');
    const v = fixture.componentInstance.form.getRawValue();
    expect(v.livreurId).toBe(1);
    expect(v.colisPrevus).toBeNull();
  });
});
