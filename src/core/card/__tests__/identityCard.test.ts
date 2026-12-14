import { buildTd1, SYNTHETIC_ID_NUMBER } from '../../mrz/__fixtures__/buildTd1';
import { parseMrz, type IdentityCardMrz } from '../../mrz/parseMrz';
import { syntheticFrontLines } from '../__fixtures__/syntheticFrontSide';
import { parseFrontSide, type FrontSide } from '../frontSide';
import {
  checkConsistency,
  combineCardSides,
  isCombinable,
  type CombinableMrz,
} from '../identityCard';

const NOW = new Date('2026-06-01T00:00:00Z');

function validMrz(input: Parameters<typeof buildTd1>[0] = {}): CombinableMrz {
  const mrz = parseMrz(buildTd1(input), { now: NOW });
  if (!isCombinable(mrz)) {
    throw new Error('fixture MRZ is not combinable');
  }
  return mrz;
}

const front = (): FrontSide => parseFrontSide(syntheticFrontLines());

describe('combineCardSides', () => {
  it('takes checked fields from the MRZ and names from the Visual Zone', () => {
    const card = combineCardSides(front(), validMrz());
    expect(card).toMatchObject({
      idNumber: SYNTHETIC_ID_NUMBER,
      documentNumber: 'Z00T00001',
      birthDate: '1990-01-01',
      expiryDate: '2033-01-01',
      sex: 'female',
      nationality: 'TUR',
      surname: 'ÖRNEK',
      givenNames: 'TEST KİŞİ',
      diacriticsUnreliable: false,
      consistencyFlags: [],
    });
  });

  it('falls back to MRZ names when the Front Side has none', () => {
    const card = combineCardSides({ ...front(), givenNames: null }, validMrz());
    expect(card.surname).toBe('ORNEK');
    expect(card.givenNames).toBe('TEST KISI');
    expect(card.diacriticsUnreliable).toBe(true);
  });

  it('passes on unreliable diacritics from the Front Side', () => {
    const card = combineCardSides(
      { ...front(), diacriticsUnreliable: true },
      validMrz()
    );
    expect(card.diacriticsUnreliable).toBe(true);
  });
});

describe('checkConsistency', () => {
  it('flags every field that disagrees', () => {
    const flags = checkConsistency(
      {
        ...front(),
        idNumber: '1000000014X',
        documentNumber: 'Z00T00002',
        birthDate: '1990-01-02',
        expiryDate: '2033-01-02',
        sex: 'male',
        surname: 'BAŞKA',
        givenNames: 'KİŞİ',
      },
      validMrz()
    );
    expect(flags.map((flag) => flag.field)).toEqual([
      'idNumber',
      'documentNumber',
      'birthDate',
      'expiryDate',
      'sex',
      'surname',
      'givenNames',
    ]);
  });

  it('does not flag fields missing from the Front Side', () => {
    const empty: FrontSide = {
      idNumber: null,
      surname: null,
      givenNames: null,
      birthDate: null,
      sex: null,
      documentNumber: null,
      expiryDate: null,
      nationality: null,
      diacriticsUnreliable: false,
    };
    expect(checkConsistency(empty, validMrz())).toEqual([]);
  });

  it('accepts names the MRZ cut short', () => {
    const longGiven = ['UZUNBIRISIM', 'DAHAUZUNISIM'];
    const mrz = validMrz({ givenNames: longGiven });
    expect(mrz.givenNames.length).toBeLessThan(longGiven.join(' ').length);
    const flags = checkConsistency(
      { ...front(), givenNames: 'UZUNBİRİSİM DAHAUZUNİSİM' },
      mrz
    );
    expect(flags).toEqual([]);
  });

  it('does not accept a prefix when the MRZ name was not cut short', () => {
    const flags = checkConsistency(
      { ...front(), givenNames: 'TEST KİŞİ EK' },
      validMrz()
    );
    expect(flags).toEqual([{ field: 'givenNames' }]);
  });
});

describe('isCombinable', () => {
  const mrz = validMrz();
  it('needs a valid MRZ with an ID Number and real dates', () => {
    expect(isCombinable(mrz)).toBe(true);
    const variants: IdentityCardMrz[] = [
      { ...mrz, valid: false },
      { ...mrz, idNumber: null },
      { ...mrz, birthDate: null },
      { ...mrz, expiryDate: null },
    ];
    for (const variant of variants) {
      expect(isCombinable(variant)).toBe(false);
    }
  });
});
