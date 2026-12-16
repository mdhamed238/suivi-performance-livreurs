import { FormControl, FormGroup } from '@angular/forms';
import { coherentCountsValidator } from './tournee-validators';

type Counts = { colisPrevus: number | null; colisLivres: number | null; dnr: number | null; photosConformes: number | null };

function validate(v: Counts) {
  const group = new FormGroup({
    colisPrevus: new FormControl(v.colisPrevus),
    colisLivres: new FormControl(v.colisLivres),
    dnr: new FormControl(v.dnr),
    photosConformes: new FormControl(v.photosConformes),
  });
  return coherentCountsValidator(group);
}

describe('coherentCountsValidator', () => {
  it('accepte des compteurs cohérents', () => {
    expect(validate({ colisPrevus: 10, colisLivres: 10, dnr: 0, photosConformes: 10 })).toBeNull();
  });

  it('refuse plus de livrés que de prévus', () => {
    expect(validate({ colisPrevus: 10, colisLivres: 11, dnr: 0, photosConformes: 0 })).toEqual({ livresSupPrevus: true });
  });

  it('refuse plus de DNR ou de photos que de livrés', () => {
    expect(validate({ colisPrevus: 10, colisLivres: 5, dnr: 6, photosConformes: 6 })).toEqual({ dnrSupLivres: true, photosSupLivres: true });
  });

  it('ignore une comparaison quand une valeur manque', () => {
    expect(validate({ colisPrevus: null, colisLivres: 5, dnr: 0, photosConformes: 0 })).toBeNull();
  });
});
