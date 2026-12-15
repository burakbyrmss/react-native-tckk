import { TckkError } from '../errors';
import { isCheckDigitValid } from './checkDigit';
import { parseMrzDate } from './dates';

/** The holder's sex, from the MRZ's `F`, `M` or `<`. */
export type Sex = 'female' | 'male' | 'unspecified';

/** A TD1 (3 x 30) MRZ split into its ICAO 9303 fields. Filler `<` is removed from values. */
export type Td1 = {
  documentCode: string;
  issuingState: string;
  documentNumber: string;
  optionalData1: string;
  /** ISO date, or null when the digits are not a real date. */
  birthDate: string | null;
  sex: Sex;
  /** ISO date, or null when the digits are not a real date. */
  expiryDate: string | null;
  nationality: string;
  optionalData2: string;
  surname: string;
  givenNames: string;
  checks: {
    documentNumber: boolean;
    birthDate: boolean;
    expiryDate: boolean;
    composite: boolean;
  };
};

export const TD1_LINE_LENGTH = 30;
const MRZ_LINE = /^[0-9A-Z<]{30}$/;

const SEX: Record<string, Sex> = {
  'F': 'female',
  'M': 'male',
  'X': 'unspecified',
  '<': 'unspecified',
};

function stripFillers(value: string): string {
  return value.replace(/<+$/, '').replace(/</g, ' ').trim();
}

function invalidFormat(): TckkError {
  return new TckkError(
    'MRZ_FORMAT_INVALID',
    'An MRZ must be three lines of 30 characters (0-9, A-Z, <) with a valid sex field.'
  );
}

/**
 * Splits a TD1 MRZ into fields and verifies its check digits.
 * Throws `MRZ_FORMAT_INVALID` only when the structure is wrong;
 * failed check digits are reported in `checks`, never thrown.
 */
export function parseTd1(
  lines: readonly string[],
  now: Date = new Date()
): Td1 {
  if (lines.length !== 3 || !lines.every((line) => MRZ_LINE.test(line))) {
    throw invalidFormat();
  }
  const [line1, line2, line3] = lines as readonly [string, string, string];
  const sex = SEX[line2.charAt(7)];
  if (sex === undefined) {
    throw invalidFormat();
  }

  const { documentNumber, documentNumberCheck, optionalData1 } =
    readDocumentNumber(line1);

  const birthDigits = line2.slice(0, 6);
  const expiryDigits = line2.slice(8, 14);
  const birthDate = parseMrzDate(birthDigits, 'birth', now);
  const expiryDate = parseMrzDate(expiryDigits, 'expiry', now);

  const compositeField =
    line1.slice(5, 30) +
    line2.slice(0, 7) +
    line2.slice(8, 15) +
    line2.slice(18, 29);

  const name = line3.replace(/<+$/, '');
  const separator = name.indexOf('<<');
  const surname = separator === -1 ? name : name.slice(0, separator);
  const givenNames = separator === -1 ? '' : name.slice(separator + 2);

  return {
    documentCode: stripFillers(line1.slice(0, 2)),
    issuingState: stripFillers(line1.slice(2, 5)),
    documentNumber,
    optionalData1: stripFillers(optionalData1),
    birthDate,
    sex,
    expiryDate,
    nationality: stripFillers(line2.slice(15, 18)),
    optionalData2: stripFillers(line2.slice(18, 29)),
    surname: stripFillers(surname),
    givenNames: stripFillers(givenNames).replace(/\s+/g, ' '),
    checks: {
      documentNumber: documentNumberCheck,
      birthDate:
        birthDate !== null && isCheckDigitValid(birthDigits, line2.charAt(6)),
      expiryDate:
        expiryDate !== null &&
        isCheckDigitValid(expiryDigits, line2.charAt(14)),
      composite: isCheckDigitValid(compositeField, line2.charAt(29)),
    },
  };
}

/**
 * Reads the document number, including the ICAO overflow case: when it is longer than
 * 9 characters, position 15 holds `<` and the remaining characters plus the check digit
 * start the optional data.
 */
function readDocumentNumber(line1: string): {
  documentNumber: string;
  documentNumberCheck: boolean;
  optionalData1: string;
} {
  const head = line1.slice(5, 14);
  const checkChar = line1.charAt(14);
  const optional = line1.slice(15, 30);

  if (checkChar === '<' && !head.includes('<')) {
    const overflow = /^([0-9A-Z]*)([0-9])(?:<|$)/.exec(optional);
    if (overflow) {
      // Both groups always participate in a match.
      const extension = overflow[1]!;
      const check = overflow[2]!;
      const documentNumber = head + extension;
      return {
        documentNumber,
        documentNumberCheck: isCheckDigitValid(documentNumber, check),
        optionalData1: optional.slice(extension.length + 1),
      };
    }
  }

  return {
    documentNumber: stripFillers(head),
    documentNumberCheck: isCheckDigitValid(head, checkChar),
    optionalData1: optional,
  };
}
