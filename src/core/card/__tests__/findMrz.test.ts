import { buildTd1 } from '../../mrz/__fixtures__/buildTd1';
import { findValidMrz, fitMrzLine, textRows } from '../findMrz';
import type { TextLine } from '../text';

const NOW = new Date('2026-06-01T00:00:00Z');

const at = (text: string, x: number, y: number, width = 0.9): TextLine => ({
  text,
  box: { x, y, width, height: 0.05 },
});

const mrzLines = (lines: readonly string[]): TextLine[] =>
  lines.map((text, row) => at(text, 0.05, 0.6 + row * 0.1));

describe('textRows', () => {
  it('joins pieces of one row left to right and orders rows top to bottom', () => {
    expect(
      textRows([at('C', 0.1, 0.5), at('B', 0.5, 0.2), at('A', 0.1, 0.21)])
    ).toEqual(['AB', 'C']);
  });
});

describe('fitMrzLine', () => {
  const line = 'I<TURZ00T000012<<<<<<<<<<<<<<<';

  it('keeps a 30-character line', () => {
    expect(fitMrzLine(line)).toBe(line);
  });

  it('normalizes spaces, case and filler look-alikes', () => {
    expect(fitMrzLine('i«TUR Z00T000012<<<<<<<<<<<<<<<')).toBe(line);
  });

  it('restores a few dropped trailing fillers', () => {
    expect(fitMrzLine(line.slice(0, 27))).toBe(line);
  });

  it('drops extra trailing fillers', () => {
    expect(fitMrzLine(`${line}<<`)).toBe(line);
  });

  it('rejects what cannot be an MRZ line', () => {
    expect(fitMrzLine('TÜRKİYE CUMHURİYETİ')).toBeNull();
    expect(fitMrzLine(line.slice(0, 26))).toBeNull();
    expect(fitMrzLine(`${line.slice(0, 28)}6`)).toBeNull();
    expect(fitMrzLine(`${line}AB`)).toBeNull();
  });
});

describe('findValidMrz', () => {
  it('finds the MRZ among other text', () => {
    const lines = [at('IDENTITY CARD', 0.1, 0.1), ...mrzLines(buildTd1())];
    const mrz = findValidMrz(lines, { now: NOW });
    expect(mrz?.valid).toBe(true);
    expect(mrz?.surname).toBe('ORNEK');
  });

  it('joins MRZ lines the recognizer split in two', () => {
    const [l1, l2, l3] = buildTd1();
    const lines = [
      at(l1.slice(0, 12), 0.05, 0.6, 0.4),
      at(l1.slice(12), 0.5, 0.6, 0.4),
      at(l2, 0.05, 0.7),
      at(l3, 0.05, 0.8),
    ];
    expect(findValidMrz(lines, { now: NOW })?.valid).toBe(true);
  });

  it('never returns an MRZ that fails a check digit', () => {
    const [l1, l2, l3] = buildTd1();
    const broken = l2.slice(0, 6) + (l2[6] === '9' ? '0' : '9') + l2.slice(7);
    expect(findValidMrz(mrzLines([l1, broken, l3]), { now: NOW })).toBeNull();
  });

  it('skips rows that are not a TD1 MRZ', () => {
    const [l1, l2, l3] = buildTd1();
    const badSex = l2.slice(0, 7) + '3' + l2.slice(8);
    expect(findValidMrz(mrzLines([l1, badSex, l3]), { now: NOW })).toBeNull();
    expect(findValidMrz(mrzLines([l1, 'NOT AN MRZ', l3]))).toBeNull();
    expect(findValidMrz([])).toBeNull();
  });
});
