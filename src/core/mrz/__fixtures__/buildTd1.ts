import { computeCheckDigit } from '../checkDigit';

/**
 * Builds a TD1 MRZ with correct check digits from SYNTHETIC values.
 * Never pass data copied from a real Identity Card.
 */
export type Td1Input = {
  documentCode?: string;
  issuingState?: string;
  documentNumber?: string;
  optionalData1?: string;
  birthDate?: string; // YYMMDD
  sex?: 'M' | 'F' | '<';
  expiryDate?: string; // YYMMDD
  nationality?: string;
  optionalData2?: string;
  surname?: string;
  givenNames?: string[];
};

/** The only checksum-valid ID Number fixtures may use (see synthetic-identity-values.json). */
export const SYNTHETIC_ID_NUMBER = '10000000146';

export const SYNTHETIC_CARD: Required<Td1Input> = {
  documentCode: 'I<',
  issuingState: 'TUR',
  documentNumber: 'Z00T00001',
  optionalData1: SYNTHETIC_ID_NUMBER,
  birthDate: '900101',
  sex: 'F',
  expiryDate: '330101',
  nationality: 'TUR',
  optionalData2: '',
  surname: 'ORNEK',
  givenNames: ['TEST', 'KISI'],
};

const pad = (value: string, length: number) =>
  (value + '<'.repeat(length)).slice(0, length);

export function buildTd1(input: Td1Input = {}): [string, string, string] {
  const v = { ...SYNTHETIC_CARD, ...input };
  const check = (field: string) => String(computeCheckDigit(field));

  let numberField: string;
  let optional1: string;
  if (v.documentNumber.length > 9) {
    numberField = v.documentNumber.slice(0, 9) + '<';
    optional1 = pad(
      // ICAO 9303: remaining characters, check digit, then a filler.
      v.documentNumber.slice(9) +
        check(v.documentNumber) +
        '<' +
        v.optionalData1,
      15
    );
  } else {
    const number = pad(v.documentNumber, 9);
    numberField = number + check(number);
    optional1 = pad(v.optionalData1, 15);
  }

  const line1 =
    pad(v.documentCode, 2) + pad(v.issuingState, 3) + numberField + optional1;
  const line2WithoutComposite =
    v.birthDate +
    check(v.birthDate) +
    v.sex +
    v.expiryDate +
    check(v.expiryDate) +
    pad(v.nationality, 3) +
    pad(v.optionalData2, 11);
  const composite = check(
    line1.slice(5, 30) +
      line2WithoutComposite.slice(0, 7) +
      line2WithoutComposite.slice(8, 15) +
      line2WithoutComposite.slice(18, 29)
  );
  const line3 = pad(`${v.surname}<<${v.givenNames.join('<')}`, 30);

  return [line1, line2WithoutComposite + composite, line3];
}
