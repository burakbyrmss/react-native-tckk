import { validateIdNumber } from '../idNumber';
import { toIsoDate } from '../mrz/dates';
import { correctDigits } from '../mrz/ocrCorrection';
import type { Sex } from '../mrz/td1';
import { foldTurkish, toTurkishUpperCase, type TextLine } from './text';

/** The Visual Zone of an Identity Card's Front Side. A field that could not be read is null. */
export type FrontSide = {
  idNumber: string | null;
  /** Uppercase, with Turkish characters unless `diacriticsUnreliable` is set. */
  surname: string | null;
  /** Uppercase, separated by single spaces, with Turkish characters unless `diacriticsUnreliable`. */
  givenNames: string | null;
  /** ISO `YYYY-MM-DD`. */
  birthDate: string | null;
  sex: Sex | null;
  documentNumber: string | null;
  /** ISO `YYYY-MM-DD`. */
  expiryDate: string | null;
  /** `TUR` for a Turkish citizen. */
  nationality: string | null;
  /**
   * The recognizer cannot read Turkish characters (Ç, Ğ, İ, Ö, Ş, Ü) reliably, so names
   * have been reduced to A-Z. Set on iOS when Apple Vision has no Turkish support.
   */
  diacriticsUnreliable: boolean;
};

/** Options for `parseFrontSide`. */
export type ParseFrontSideOptions = {
  /** See `FrontSide.diacriticsUnreliable`. */
  diacriticsUnreliable?: boolean;
};

type Field = Exclude<keyof FrontSide, 'diacriticsUnreliable'>;

/**
 * Bilingual labels printed above each value, matched after `foldTurkish`.
 * `ADI` must be a whole word so it does not match inside `SOYADI`.
 */
const LABELS: ReadonlyArray<readonly [Field, RegExp]> = [
  ['idNumber', /KIMLIK NO|IDENTITY NO/],
  ['surname', /SOYADI|SURNAME/],
  ['givenNames', /(?:^|[^A-Z])ADI(?:$|[^A-Z])|GIVEN NAME/],
  ['birthDate', /DOGUM TARIHI|DATE OF BIRTH/],
  ['sex', /CINSIYET|GENDER/],
  ['documentNumber', /SERI NO|DOCUMENT NO/],
  ['expiryDate', /GECERLILIK|VALID UNTIL/],
  ['nationality', /UYRUGU|NATIONALITY/],
];

/** A value sits below its label, left-aligned with it, within this many label heights. */
const MAX_VALUE_GAP_IN_LABEL_HEIGHTS = 2.5;
const MAX_LEFT_EDGE_OFFSET = 0.08;

const NAME = /^[A-ZÇĞİÖŞÜÂÎÛ]+(?: [A-ZÇĞİÖŞÜÂÎÛ]+)*$/;
const DATE = /([0-9]{2})[.\-/ ]([0-9]{2})[.\-/ ]([0-9]{4})/;
const DOCUMENT_NUMBER = /^[A-Z0-9]{9}$/;
/** Document Number shape used when its label was not found: letter, 2 digits, letter, 5 digits. */
const DOCUMENT_NUMBER_SHAPE = /^[A-Z][0-9]{2}[A-Z][0-9]{5}$/;

function labelOf(line: TextLine): Field | 'ambiguous' | null {
  const folded = foldTurkish(line.text);
  const matches = LABELS.filter(([, pattern]) => pattern.test(folded));
  if (matches.length === 0) {
    return null;
  }
  return matches.length === 1 ? matches[0]![0] : 'ambiguous';
}

function parseName(text: string, fold: boolean): string | null {
  const upper = toTurkishUpperCase(text).replace(/\s+/g, ' ').trim();
  if (!NAME.test(upper) || upper.length < 2) {
    return null;
  }
  return fold ? foldTurkish(upper) : upper;
}

function parseDate(text: string): string | null {
  const match = DATE.exec(correctDigits(text.toUpperCase()));
  if (!match) {
    return null;
  }
  const [, day, month, year] = match;
  return toIsoDate(Number(year), Number(month), Number(day));
}

/** `K/F` (kadın / female) or `E/M` (erkek / male). */
function parseSex(text: string): Sex | null {
  const first = foldTurkish(text)
    .replace(/[^A-Z]/g, '')
    .charAt(0);
  if (first === 'K' || first === 'F') {
    return 'female';
  }
  if (first === 'E' || first === 'M') {
    return 'male';
  }
  return null;
}

function compact(text: string): string {
  return foldTurkish(text).replace(/[\s.]/g, '');
}

function parseIdNumber(text: string): string | null {
  const digits = correctDigits(compact(text));
  return /^[0-9]{11}$/.test(digits) && validateIdNumber(digits) ? digits : null;
}

function parseDocumentNumber(text: string): string | null {
  const value = compact(text);
  return DOCUMENT_NUMBER.test(value) ? value : null;
}

function parseNationality(text: string): string | null {
  return /TUR|T\.?C/.test(compact(text)) ? 'TUR' : null;
}

function parseField(field: Field, text: string, fold: boolean) {
  switch (field) {
    case 'idNumber':
      return parseIdNumber(text);
    case 'surname':
    case 'givenNames':
      return parseName(text, fold);
    case 'birthDate':
    case 'expiryDate':
      return parseDate(text);
    case 'sex':
      return parseSex(text);
    case 'documentNumber':
      return parseDocumentNumber(text);
    case 'nationality':
      return parseNationality(text);
  }
}

/** The nearest unlabelled line below `label` and left-aligned with it. */
function valueBelow(
  label: TextLine,
  values: readonly TextLine[]
): TextLine | null {
  const labelBottom = label.box.y + label.box.height;
  let best: TextLine | null = null;
  for (const line of values) {
    const gap = line.box.y - labelBottom;
    if (
      line.box.y > label.box.y + label.box.height / 2 &&
      gap <= label.box.height * MAX_VALUE_GAP_IN_LABEL_HEIGHTS &&
      Math.abs(line.box.x - label.box.x) <= MAX_LEFT_EDGE_OFFSET &&
      (best === null || line.box.y < best.box.y)
    ) {
      best = line;
    }
  }
  return best;
}

/**
 * Reads the Visual Zone from the text lines of a Front Side, in card coordinates.
 *
 * Each value is found under its printed label. Where a label was not recognized, fields
 * with a distinctive shape are still found: a checksum-valid ID Number anywhere, a Document
 * Number by its shape, and dates by order (the earliest is the birth date, the latest the
 * expiry). Names are only taken from under their labels.
 */
export function parseFrontSide(
  lines: readonly TextLine[],
  options: ParseFrontSideOptions = {}
): FrontSide {
  const fold = options.diacriticsUnreliable ?? false;
  const result: FrontSide = {
    idNumber: null,
    surname: null,
    givenNames: null,
    birthDate: null,
    sex: null,
    documentNumber: null,
    expiryDate: null,
    nationality: null,
    diacriticsUnreliable: fold,
  };

  const labels: Array<[Field, TextLine]> = [];
  const values: TextLine[] = [];
  for (const line of lines) {
    const label = labelOf(line);
    if (label === null) {
      values.push(line);
    } else if (label !== 'ambiguous') {
      labels.push([label, line]);
    }
  }

  const used = new Set<TextLine>();
  for (const [field, label] of labels) {
    const value = valueBelow(label, values);
    const parsed = value && parseField(field, value.text, fold);
    if (value && parsed && result[field] === null) {
      Object.assign(result, { [field]: parsed });
      used.add(value);
    }
  }

  const unused = values.filter((line) => !used.has(line));
  result.idNumber ??= firstParsed(unused, parseIdNumber);
  result.documentNumber ??= firstParsed(unused, (text) => {
    const value = compact(text);
    return DOCUMENT_NUMBER_SHAPE.test(value) ? value : null;
  });
  fillDatesByOrder(result, unused);
  return result;
}

function firstParsed(
  lines: readonly TextLine[],
  parse: (text: string) => string | null
): string | null {
  for (const line of lines) {
    const value = parse(line.text);
    if (value !== null) {
      return value;
    }
  }
  return null;
}

function fillDatesByOrder(result: FrontSide, lines: readonly TextLine[]) {
  const taken = [result.birthDate, result.expiryDate];
  const dates = lines
    .map((line) => parseDate(line.text))
    .filter((date): date is string => date !== null && !taken.includes(date))
    .sort();
  const earliest = dates[0];
  const latest = dates[dates.length - 1];
  if (result.birthDate === null && result.expiryDate === null) {
    // One unlabelled date alone cannot be told apart.
    if (earliest !== undefined && latest !== undefined && earliest !== latest) {
      result.birthDate = earliest;
      result.expiryDate = latest;
    }
  } else if (result.birthDate === null) {
    result.birthDate =
      dates.filter((date) => date < result.expiryDate!).shift() ?? null;
  } else if (result.expiryDate === null) {
    result.expiryDate =
      dates.filter((date) => date > result.birthDate!).pop() ?? null;
  }
}

/** Enough of the Front Side to accept it: the ID Number and both names. */
export function isFrontSideComplete(front: FrontSide): boolean {
  return (
    front.idNumber !== null &&
    front.surname !== null &&
    front.givenNames !== null
  );
}

/** Fills the gaps in `primary` with values from `fallback`. */
export function mergeFrontSides(
  primary: FrontSide,
  fallback: FrontSide
): FrontSide {
  const merged = { ...primary };
  for (const [field] of LABELS) {
    if (merged[field] === null) {
      Object.assign(merged, { [field]: fallback[field] });
    }
  }
  merged.diacriticsUnreliable =
    primary.diacriticsUnreliable || fallback.diacriticsUnreliable;
  return merged;
}
