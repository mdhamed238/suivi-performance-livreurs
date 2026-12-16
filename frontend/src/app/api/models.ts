export interface Livreur {
  id: number;
  nom: string;
  dateEntree: string;
  actif: boolean;
}

export interface Tournee {
  id: number;
  livreurId: number;
  livreurNom: string;
  dateTournee: string;
  colisPrevus: number;
  colisLivres: number;
  dnr: number;
  photosConformes: number;
  tauxLivraison: number | null;
  tauxPhotos: number | null;
}

export interface CreateTournee {
  livreurId: number;
  dateTournee: string;
  colisPrevus: number;
  colisLivres: number;
  dnr: number;
  photosConformes: number;
}

export interface DashboardRow {
  livreurId: number;
  nom: string;
  actif: boolean;
  joursTravailles: number;
  colisPrevus: number;
  colisLivres: number;
  tauxLivraison: number | null;
  nbDnr: number;
  photosConformes: number;
  tauxPhotos: number | null;
  alerteLivraison: boolean;
  alertePhotos: boolean;
  alerteDnr: boolean;
  sousObjectif: boolean;
}

export interface EvolutionJour {
  date: string;
  tournees: number;
  colisPrevus: number;
  colisLivres: number;
  tauxLivraison: number | null;
  nbDnr: number;
  photosConformes: number;
  tauxPhotos: number | null;
}

/** Seuils configurés côté serveur : alerte si taux < min, ou si DNR ≥ seuil. */
export interface Objectifs {
  tauxLivraisonMin: number;
  tauxPhotosMin: number;
  dnrSeuil: number;
}

export interface TauxLivreur {
  livreurId: number;
  nom: string;
  tournees: number;
  colisPrevus: number;
  colisLivres: number;
  tauxLivraison: number | null;
}

export interface CumulDnr {
  livreurId: number;
  nom: string;
  tournees: number;
  nbDnr: number;
}

export interface ProblemDetail {
  status: number;
  detail?: string;
  errors?: Record<string, string>;
}
