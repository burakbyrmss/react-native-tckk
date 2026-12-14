import { TckkError } from '../../errors';
import { parseTd1 } from '../td1';
import { buildTd1 } from '../__fixtures__/buildTd1';

const NOW = new Date(Date.UTC(2026, 11, 14));

// ICAO 9303 Part 5 TD1 specimen: fictional state "Utopia", not a real person.
const ICAO_SPECIMEN = [
  'I<UTOD231458907<<<<<<<<<<<<<<<',
  '7408122F1204159UTO<<<<<<<<<<<6',
  'ERIKSSON<<ANNA<MARIA<<<<<<<<<<',
];

describe('parseTd1', () => {
  it('parses the ICAO specimen with all checks passing', () => {
    expect(parseTd1(ICAO_SPECIMEN, NOW)).toEqual({
      documentCode: 'I',
      issuingState: 'UTO',
      documentNumber: 'D23145890',
      optionalData1: '',
      birthDate: '1974-08-12',
      sex: 'female',
      expiryDate: '2012-04-15',
      nationality: 'UTO',
      optionalData2: '',
      surname: 'ERIKSSON',
      givenNames: 'ANNA MARIA',
      checks: {
        documentNumber: true,
        birthDate: true,
        expiryDate: true,
        composite: true,
      },
    });
  });

  it('reads a document number that overflows into the optional data', () => {
    const lines = buildTd1({
      documentNumber: 'Z00T0000123',
      optionalData1: '',
    });
    const td1 = parseTd1(lines, NOW);
    expect(td1.documentNumber).toBe('Z00T0000123');
    expect(td1.checks.documentNumber).toBe(true);
    expect(td1.checks.composite).toBe(true);
  });

  it('defaults the reference date to now', () => {
    expect(parseTd1(ICAO_SPECIMEN).birthDate).toBe('1974-08-12');
  });

  it('fails the document number check for a filler check digit without overflow', () => {
    const [line1, line2, line3] = ICAO_SPECIMEN as [string, string, string];
    const filler = line1.slice(0, 14) + '<' + line1.slice(15);
    expect(parseTd1([filler, line2, line3], NOW).checks.documentNumber).toBe(
      false
    );
  });

  it('reports a failed check digit instead of throwing', () => {
    const [line1, line2, line3] = ICAO_SPECIMEN as [string, string, string];
    const tampered = line2.replace('7408122', '7408132');
    const td1 = parseTd1([line1, tampered, line3], NOW);
    expect(td1.checks.birthDate).toBe(false);
    expect(td1.checks.composite).toBe(false);
  });

  it('marks impossible dates as null and failed', () => {
    const td1 = parseTd1(buildTd1({ birthDate: '901332' }), NOW);
    expect(td1.birthDate).toBeNull();
    expect(td1.checks.birthDate).toBe(false);
  });

  it('handles a surname with no given names', () => {
    const td1 = parseTd1(buildTd1({ givenNames: [] }), NOW);
    expect(td1.surname).toBe('ORNEK');
    expect(td1.givenNames).toBe('');
  });

  it.each([
    ['two lines', ICAO_SPECIMEN.slice(0, 2)],
    ['short line', [...ICAO_SPECIMEN.slice(0, 2), 'ERIKSSON<<ANNA']],
    ['lowercase', ICAO_SPECIMEN.map((l) => l.toLowerCase())],
    [
      'invalid sex',
      [
        ICAO_SPECIMEN[0]!,
        ICAO_SPECIMEN[1]!.replace('2F', '2Q'),
        ICAO_SPECIMEN[2]!,
      ],
    ],
  ])('throws MRZ_FORMAT_INVALID for %s', (_, lines) => {
    const error = (() => {
      try {
        parseTd1(lines, NOW);
      } catch (e) {
        return e;
      }
      return undefined;
    })();
    expect(error).toBeInstanceOf(TckkError);
    expect((error as TckkError).code).toBe('MRZ_FORMAT_INVALID');
  });
});
