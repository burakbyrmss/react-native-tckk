import { validateIdNumber } from '../idNumber';
import { correctDigits, correctTd1, normalizeMrzLine } from './ocrCorrection';
import { parseTd1, type Sex } from './td1';

/** The MRZ of an Identity Card, read from its Back Side. */
export type IdentityCardMrz = {
  documentCode: string;
  issuingState: string;
  documentNumber: string;
  /** Null when the optional data does not start with 11 digits. */
  idNumber: string | null;
  surname: string;
  /** Given names separated by single spaces. */
  givenNames: string;
  /** ISO `YYYY-MM-DD`, or null when not a real date. */
  birthDate: string | null;
  /** ISO `YYYY-MM-DD`, or null when not a real date. */
  expiryDate: string | null;
  sex: Sex;
  nationality: string;
  checks: {
    documentNumber: boolean;
    birthDate: boolean;
    expiryDate: boolean;
    composite: boolean;
    idNumber: boolean;
    /** Issuing state is TUR and the document code starts with I (identity card). */
    identityCard: boolean;
  };
  /** Every check passed. Only a valid MRZ may be trusted. */
  valid: boolean;
};

/** Options for `parseMrz`. */
export type ParseMrzOptions = {
  /** Reference date used to pick the century of the birth date. Defaults to now. */
  now?: Date;
};

const ID_NUMBER_LENGTH = 11;
const OPTIONAL_DATA_START = 15;

/**
 * Assumption to confirm in the M1 spike: on an Identity Card the ID Number fills the
 * first 11 characters of line 1's optional data, so those positions hold only digits.
 * Corrected at line level so the composite check digit sees the corrected characters.
 * Skipped when the document number overflows into the optional data.
 */
function correctIdNumberSpan(lines: string[]): string[] {
  const [line1, ...rest] = lines;
  if (line1 === undefined || line1.charAt(OPTIONAL_DATA_START - 1) === '<') {
    return lines;
  }
  const end = OPTIONAL_DATA_START + ID_NUMBER_LENGTH;
  return [
    line1.slice(0, OPTIONAL_DATA_START) +
      correctDigits(line1.slice(OPTIONAL_DATA_START, end)) +
      line1.slice(end),
    ...rest,
  ];
}

/**
 * Parses and validates the MRZ of an Identity Card from three OCR'd lines.
 * Lines are normalized and look-alike characters corrected before check digits are verified.
 *
 * Throws `TckkError` with code `MRZ_FORMAT_INVALID` when the lines are not a TD1 MRZ.
 */
export function parseMrz(
  lines: readonly string[],
  options: ParseMrzOptions = {}
): IdentityCardMrz {
  const corrected = correctIdNumberSpan(
    correctTd1(lines.map(normalizeMrzLine))
  );
  const td1 = parseTd1(corrected, options.now);

  const idCandidate = td1.optionalData1.slice(0, ID_NUMBER_LENGTH);
  const idNumber = /^[0-9]{11}$/.test(idCandidate) ? idCandidate : null;

  const checks = {
    ...td1.checks,
    idNumber: idNumber !== null && validateIdNumber(idNumber),
    identityCard:
      td1.issuingState === 'TUR' && td1.documentCode.startsWith('I'),
  };

  return {
    documentCode: td1.documentCode,
    issuingState: td1.issuingState,
    documentNumber: td1.documentNumber,
    idNumber,
    surname: td1.surname,
    givenNames: td1.givenNames,
    birthDate: td1.birthDate,
    expiryDate: td1.expiryDate,
    sex: td1.sex,
    nationality: td1.nationality,
    checks,
    valid: Object.values(checks).every(Boolean),
  };
}
