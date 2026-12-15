import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { validateIdNumber } from '../core/idNumber';
import { computeCheckDigit } from '../core/mrz/checkDigit';
import allowlist from '../__fixtures__/synthetic-identity-values.json';

/**
 * Data policy: the repository holds no real identity data, anywhere: not in fixtures,
 * tests, docs, examples or native code. Identity values must be synthetic and listed in
 * synthetic-identity-values.json. Failures name the file and line, never the value.
 */
const ROOT = join(__dirname, '..', '..');

/** Vendored, generated or binary content that cannot hold hand-written data. */
const SKIPPED =
  /^(\.yarn\/|yarn\.lock$|lib\/|coverage\/|example\/(android|ios|dist|\.expo)\/)/;
const IMAGE = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.heif',
  '.webp',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
]);
/** App icons and splash art: the only images allowed. Card or face photos never are. */
const ALLOWED_IMAGES =
  /^example\/assets\/(icon|splash-icon|android-icon-[a-z]+)\.png$/;

const ID_NUMBER = /(?<![0-9])[1-9][0-9]{10}(?![0-9])/g;
/** The shape of an Identity Card's Document Number (serial number): a letter, two digits, a letter, five digits. */
const DOCUMENT_NUMBER =
  /(?<![A-Za-z0-9])[A-Z][0-9]{2}[A-Z][0-9]{5}(?![A-Za-z0-9])/g;
/** Line 1 of a Turkish TD1 MRZ: document code, issuing state, Document Number and its check digit. */
const MRZ_LINE_1 = /I[A-Z<]TUR([A-Z0-9<]{9})([0-9<])/g;

function repositoryFiles(): string[] {
  const output = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  return output
    .split('\0')
    .filter((path) => path !== '' && !SKIPPED.test(path));
}

type Violation = { path: string; line: number; rule: string };

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split('\n').length;
}

/** Finds identity values in one file's text that are not in the allowlist. */
function scan(path: string, text: string): Violation[] {
  const idNumbers = new Set(allowlist.idNumbers);
  const documentNumbers = new Set(allowlist.documentNumbers);
  const found = (
    rule: string,
    regex: RegExp,
    keep: (m: RegExpMatchArray) => boolean
  ) =>
    [...text.matchAll(regex)]
      .filter(keep)
      .map((m) => ({ path, line: lineOf(text, m.index ?? 0), rule }));
  return [
    ...found(
      'ID Number',
      ID_NUMBER,
      (m) => validateIdNumber(m[0]) && !idNumbers.has(m[0])
    ),
    ...found(
      'Document Number',
      DOCUMENT_NUMBER,
      (m) => !documentNumbers.has(m[0])
    ),
    ...found('MRZ', MRZ_LINE_1, (m) => {
      const documentNumber = m[1]!.replace(/<+$/, '');
      return (
        String(computeCheckDigit(m[1]!)) === m[2] &&
        !documentNumbers.has(documentNumber)
      );
    }),
  ];
}

describe('data policy', () => {
  const files = repositoryFiles();

  it('sees the repository', () => {
    expect(files).toContain('package.json');
    expect(files.length).toBeGreaterThan(50);
  });

  it('contains no images except app icons', () => {
    const images = files.filter(
      (path) =>
        IMAGE.has(extname(path).toLowerCase()) && !ALLOWED_IMAGES.test(path)
    );
    expect(images).toEqual([]);
  });

  it('contains no identity values outside the synthetic allowlist', () => {
    const violations = files
      .filter((path) => !IMAGE.has(extname(path).toLowerCase()))
      .flatMap((path) => {
        const text = readFileSync(join(ROOT, path), 'utf8');
        return text.includes('\0') ? [] : scan(path, text);
      });
    expect(violations).toEqual([]);
  });

  describe('detects', () => {
    // Values built here at run time, so this file itself stays clean.
    const nine = '123456789';
    const idNumber = `${nine}${['5', '0'].join('')}`;
    const documentNumber = ['A', '12', 'B', '34567'].join('');

    it.each([
      ['a checksum-valid ID Number', `const id = '${idNumber}';`, 'ID Number'],
      ['a Document Number', `serial: ${documentNumber}`, 'Document Number'],
      [
        'a valid MRZ line 1',
        `I<TUR${documentNumber}${computeCheckDigit(documentNumber)}`,
        'MRZ',
      ],
    ])('%s', (_name, text, rule) => {
      expect(scan('x.ts', text).map((v) => v.rule)).toContain(rule);
    });

    it('but not the synthetic values', () => {
      expect(scan('x.ts', "'10000000146' 'Z00T00001' I<TURZ00T000012")).toEqual(
        []
      );
    });
  });
});
