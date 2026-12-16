import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { NOM_APPLICATION, TitreStrategy } from './titre.strategy';

@Component({ template: '' })
class VideComponent {}

describe('TitreStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'page', component: VideComponent, title: 'Statistiques' },
          { path: 'sans-titre', component: VideComponent },
        ]),
        { provide: TitleStrategy, useClass: TitreStrategy },
      ],
    });
  });

  it("ajoute le nom de l'application au titre de la page", async () => {
    await TestBed.inject(Router).navigateByUrl('/page');
    expect(TestBed.inject(Title).getTitle()).toBe(`Statistiques · ${NOM_APPLICATION}`);
  });

  it("affiche seulement le nom de l'application sans titre de page", async () => {
    await TestBed.inject(Router).navigateByUrl('/sans-titre');
    expect(TestBed.inject(Title).getTitle()).toBe(NOM_APPLICATION);
    expect(NOM_APPLICATION).toBe('Suivi de performance des livreurs');
  });
});
