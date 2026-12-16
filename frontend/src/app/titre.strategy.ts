import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const NOM_APPLICATION = 'Suivi de performance des livreurs';

/** Titre d'onglet « Page · Suivi de performance des livreurs ». */
@Injectable()
export class TitreStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} · ${NOM_APPLICATION}` : NOM_APPLICATION);
  }
}
