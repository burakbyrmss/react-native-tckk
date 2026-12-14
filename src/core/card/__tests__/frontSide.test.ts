import { SYNTHETIC_ID_NUMBER } from '../../mrz/__fixtures__/buildTd1';
import { syntheticFrontLines } from '../__fixtures__/syntheticFrontSide';
import {
  isFrontSideComplete,
  mergeFrontSides,
  parseFrontSide,
  type FrontSide,
} from '../frontSide';
import type { TextLine } from '../text';

const EXPECTED: FrontSide = {
  idNumber: SYNTHETIC_ID_NUMBER,
  surname: 'ÖRNEK',
  givenNames: 'TEST KİŞİ',
  birthDate: '1990-01-01',
  sex: 'female',
  documentNumber: 'Z00T00001',
  expiryDate: '2033-01-01',
  nationality: 'TUR',
  diacriticsUnreliable: false,
};

describe('parseFrontSide', () => {
  it('reads every field under its label', () => {
    expect(parseFrontSide(syntheticFrontLines())).toEqual(EXPECTED);
  });

  it('does not depend on the order of the lines', () => {
    expect(parseFrontSide(syntheticFrontLines().reverse())).toEqual(EXPECTED);
  });

  it('reduces names to A-Z when diacritics are unreliable', () => {
    const front = parseFrontSide(syntheticFrontLines(), {
      diacriticsUnreliable: true,
    });
    expect(front.surname).toBe('ORNEK');
    expect(front.givenNames).toBe('TEST KISI');
    expect(front.diacriticsUnreliable).toBe(true);
  });

  it('uppercases names with Turkish rules', () => {
    const front = parseFrontSide(
      syntheticFrontLines({ values: { givenNames: 'test  kişi' } })
    );
    expect(front.givenNames).toBe('TEST KİŞİ');
  });

  it('corrects look-alike characters in dates and the ID Number', () => {
    const front = parseFrontSide(
      syntheticFrontLines({
        values: { birthDate: 'O1.O1.199O', idNumber: '1OOOOOOO146' },
      })
    );
    expect(front.birthDate).toBe('1990-01-01');
    expect(front.idNumber).toBe(SYNTHETIC_ID_NUMBER);
  });

  it('reads male as E/M', () => {
    expect(
      parseFrontSide(syntheticFrontLines({ values: { sex: 'E/M' } })).sex
    ).toBe('male');
    expect(
      parseFrontSide(syntheticFrontLines({ values: { sex: 'M' } })).sex
    ).toBe('male');
    expect(
      parseFrontSide(syntheticFrontLines({ values: { sex: 'F' } })).sex
    ).toBe('female');
  });

  it('leaves unreadable values null', () => {
    const front = parseFrontSide(
      syntheticFrontLines({
        values: {
          idNumber: '10000000147', // checksum fails
          surname: 'ÖRN3K',
          givenNames: 'X',
          birthDate: '32.13.1990',
          sex: '?',
          documentNumber: 'Z00T',
          nationality: 'XYZ',
          expiryDate: null,
        },
      })
    );
    expect(front).toEqual({
      idNumber: null,
      surname: null,
      givenNames: null,
      birthDate: null,
      sex: null,
      documentNumber: null,
      expiryDate: null,
      nationality: null,
      diacriticsUnreliable: false,
    });
  });

  it('finds fields with a distinctive shape when their labels are missing', () => {
    const front = parseFrontSide(
      syntheticFrontLines({
        withoutLabels: [
          'idNumber',
          'documentNumber',
          'birthDate',
          'expiryDate',
        ],
      })
    );
    expect(front.idNumber).toBe(SYNTHETIC_ID_NUMBER);
    expect(front.documentNumber).toBe('Z00T00001');
    expect(front.birthDate).toBe('1990-01-01');
    expect(front.expiryDate).toBe('2033-01-01');
  });

  it('takes names only from under their labels', () => {
    const front = parseFrontSide(
      syntheticFrontLines({ withoutLabels: ['surname', 'givenNames'] })
    );
    expect(front.surname).toBeNull();
    expect(front.givenNames).toBeNull();
  });

  it('fills a missing expiry with a later date and a missing birth date with an earlier one', () => {
    expect(
      parseFrontSide(syntheticFrontLines({ withoutLabels: ['expiryDate'] }))
        .expiryDate
    ).toBe('2033-01-01');
    expect(
      parseFrontSide(syntheticFrontLines({ withoutLabels: ['birthDate'] }))
        .birthDate
    ).toBe('1990-01-01');
  });

  it('does not guess when the order of dates says nothing', () => {
    const lonely = parseFrontSide(
      syntheticFrontLines({
        withoutLabels: ['birthDate', 'expiryDate'],
        values: { expiryDate: null },
      })
    );
    expect(lonely.birthDate).toBeNull();
    expect(lonely.expiryDate).toBeNull();

    const tooEarly = parseFrontSide(
      syntheticFrontLines({
        withoutLabels: ['expiryDate'],
        values: { expiryDate: '01.01.1980' },
      })
    );
    expect(tooEarly.expiryDate).toBeNull();

    const tooLate = parseFrontSide(
      syntheticFrontLines({
        withoutLabels: ['birthDate'],
        values: { birthDate: '01.01.2040' },
      })
    );
    expect(tooLate.birthDate).toBeNull();
  });

  it('ignores a line that matches two labels and values far below a label', () => {
    const merged: TextLine = {
      text: 'Doğum Tarihi / Date of Birth   Cinsiyeti / Gender',
      box: { x: 0.36, y: 0.2, width: 0.6, height: 0.04 },
    };
    const farValue: TextLine = {
      text: 'ÖRNEK',
      box: { x: 0.36, y: 0.6, width: 0.3, height: 0.04 },
    };
    const label: TextLine = {
      text: 'Soyadı / Surname',
      box: { x: 0.36, y: 0.3, width: 0.3, height: 0.04 },
    };
    const front = parseFrontSide([merged, label, farValue]);
    expect(front.surname).toBeNull();
    expect(front.birthDate).toBeNull();
  });

  it('takes the nearest value below a label', () => {
    const label: TextLine = {
      text: 'Soyadı / Surname',
      box: { x: 0.36, y: 0.3, width: 0.3, height: 0.04 },
    };
    const lower = { text: 'UZAK', box: { ...label.box, y: 0.4 } };
    const nearer = { text: 'YAKIN', box: { ...label.box, y: 0.35 } };
    expect(parseFrontSide([label, lower, nearer]).surname).toBe('YAKIN');
    expect(parseFrontSide([label, nearer, lower]).surname).toBe('YAKIN');
  });

  it('keeps the first value when a label appears twice', () => {
    const lines = [
      ...syntheticFrontLines(),
      {
        text: 'Soyadı / Surname',
        box: { x: 0.0, y: 0.9, width: 0.3, height: 0.04 },
      },
      { text: 'BAŞKA', box: { x: 0.0, y: 0.95, width: 0.3, height: 0.04 } },
    ];
    expect(parseFrontSide(lines).surname).toBe('ÖRNEK');
  });
});

describe('isFrontSideComplete', () => {
  it('needs the ID Number and both names', () => {
    expect(isFrontSideComplete(EXPECTED)).toBe(true);
    expect(isFrontSideComplete({ ...EXPECTED, idNumber: null })).toBe(false);
    expect(isFrontSideComplete({ ...EXPECTED, surname: null })).toBe(false);
    expect(isFrontSideComplete({ ...EXPECTED, givenNames: null })).toBe(false);
  });
});

describe('mergeFrontSides', () => {
  it('fills only the gaps of the primary reading', () => {
    const primary = { ...EXPECTED, surname: null, givenNames: 'BİR' };
    const fallback = {
      ...EXPECTED,
      surname: 'İKİ',
      givenNames: 'ÜÇ',
      diacriticsUnreliable: true,
    };
    expect(mergeFrontSides(primary, fallback)).toEqual({
      ...EXPECTED,
      surname: 'İKİ',
      givenNames: 'BİR',
      diacriticsUnreliable: true,
    });
  });
});
