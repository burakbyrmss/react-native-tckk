import fc from 'fast-check';
import { parseMrz } from '../parseMrz';
import {
  buildTd1,
  SYNTHETIC_ID_NUMBER,
  type Td1Input,
} from '../__fixtures__/buildTd1';

const NOW = new Date(Date.UTC(2026, 11, 14));
const parse = (lines: readonly string[]) => parseMrz(lines, { now: NOW });

describe('parseMrz', () => {
  it('parses a synthetic Identity Card MRZ as valid', () => {
    expect(parse(buildTd1())).toEqual({
      documentCode: 'I',
      issuingState: 'TUR',
      documentNumber: 'Z00T00001',
      idNumber: SYNTHETIC_ID_NUMBER,
      surname: 'ORNEK',
      givenNames: 'TEST KISI',
      birthDate: '1990-01-01',
      expiryDate: '2033-01-01',
      sex: 'female',
      nationality: 'TUR',
      checks: {
        documentNumber: true,
        birthDate: true,
        expiryDate: true,
        composite: true,
        idNumber: true,
        identityCard: true,
      },
      valid: true,
    });
  });

  it('normalizes OCR whitespace, case and filler look-alikes', () => {
    const noisy = buildTd1().map(
      (line) =>
        ` ${line.slice(0, 10).toLowerCase()} ${line.slice(10).replace(/</g, '«')} `
    );
    expect(parse(noisy).valid).toBe(true);
  });

  it('corrects letter look-alikes inside the ID Number', () => {
    const [line1, line2, line3] = buildTd1();
    const misread = line1.slice(0, 15) + '1OOOOOOO146' + line1.slice(26);
    const mrz = parse([misread, line2, line3]);
    expect(mrz.idNumber).toBe(SYNTHETIC_ID_NUMBER);
    expect(mrz.valid).toBe(true);
  });

  it('is invalid when the ID Number checksum fails', () => {
    const mrz = parse(buildTd1({ optionalData1: '10000000147' }));
    expect(mrz.checks.idNumber).toBe(false);
    expect(mrz.checks.composite).toBe(true);
    expect(mrz.valid).toBe(false);
  });

  it('is invalid when there is no ID Number', () => {
    const mrz = parse(buildTd1({ optionalData1: '' }));
    expect(mrz.idNumber).toBeNull();
    expect(mrz.valid).toBe(false);
  });

  it('is invalid for a document not issued by Turkey', () => {
    const mrz = parse(buildTd1({ issuingState: 'UTO' }));
    expect(mrz.checks.identityCard).toBe(false);
    expect(mrz.valid).toBe(false);
  });

  it('finds the ID Number after an overflowing document number', () => {
    const mrz = parse(buildTd1({ documentNumber: 'Z00T0000123' }));
    expect(mrz.documentNumber).toBe('Z00T0000123');
    expect(mrz.idNumber).toBe(SYNTHETIC_ID_NUMBER);
    expect(mrz.valid).toBe(true);
  });

  it('defaults the reference date to now', () => {
    expect(parseMrz(buildTd1()).birthDate).toBe('1990-01-01');
  });

  it('throws MRZ_FORMAT_INVALID for empty input', () => {
    expect(() => parse([])).toThrow(
      expect.objectContaining({ code: 'MRZ_FORMAT_INVALID' })
    );
  });

  it('is invalid for a passport document code', () => {
    expect(parse(buildTd1({ documentCode: 'P<' })).checks.identityCard).toBe(
      false
    );
  });
});

describe('parseMrz properties', () => {
  const yymmdd = fc
    .date({
      min: new Date(Date.UTC(2000, 0, 1)),
      max: new Date(Date.UTC(2049, 11, 31)),
      noInvalidDate: true,
    })
    .map((d) => d.toISOString().slice(2, 10).replace(/-/g, ''));
  const letters = (min: number, max: number) =>
    fc
      .array(fc.constantFrom(...'ABCDEFGHIJKLMNOPRSTUVYZ'), {
        minLength: min,
        maxLength: max,
      })
      .map((chars) => chars.join(''));
  const card: fc.Arbitrary<Td1Input> = fc.record({
    documentNumber: fc
      .array(fc.constantFrom(...'0123456789ABCXYZ'), {
        minLength: 9,
        maxLength: 9,
      })
      .map((c) => c.join('')),
    birthDate: yymmdd,
    expiryDate: yymmdd,
    sex: fc.constantFrom('M' as const, 'F' as const),
    surname: letters(1, 12),
    givenNames: fc.array(letters(1, 6), { minLength: 1, maxLength: 2 }),
  });

  it('round-trips every synthetic card with all checks passing', () => {
    fc.assert(
      fc.property(card, (input) => {
        const mrz = parse(buildTd1(input));
        return (
          mrz.valid &&
          mrz.documentNumber === input.documentNumber &&
          mrz.surname === input.surname &&
          mrz.givenNames === input.givenNames!.join(' ')
        );
      })
    );
  });

  it('undoes look-alike letters in date fields', () => {
    const LOOKALIKE: Record<string, string> = {
      '0': 'O',
      '1': 'I',
      '2': 'Z',
      '5': 'S',
      '6': 'G',
      '8': 'B',
    };
    fc.assert(
      fc.property(card, (input) => {
        const lines = buildTd1(input);
        const [line1, line2, line3] = lines;
        const garbled =
          [...line2.slice(0, 15)].map((c) => LOOKALIKE[c] ?? c).join('') +
          line2.slice(15);
        return (
          JSON.stringify(parse([line1, garbled, line3])) ===
          JSON.stringify(parse(lines))
        );
      })
    );
  });

  it('never accepts a single wrong digit in a date', () => {
    fc.assert(
      fc.property(
        card,
        fc.integer({ min: 0, max: 11 }),
        fc.integer({ min: 1, max: 9 }),
        (input, index, delta) => {
          const [line1, line2, line3] = buildTd1(input);
          const position = index < 6 ? index : index + 2; // birth 0-5, expiry 8-13
          const changed = (Number(line2.charAt(position)) + delta) % 10;
          const tampered =
            line2.slice(0, position) + changed + line2.slice(position + 1);
          return !parse([line1, tampered, line3]).valid;
        }
      )
    );
  });
});
