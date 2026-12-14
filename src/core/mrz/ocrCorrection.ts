/**
 * OCR clean-up for a TD1 MRZ, applied before check digits are verified.
 *
 * Only positions whose character class is fixed by ICAO 9303 (digits-only or letters-only)
 * are corrected, and only between look-alike characters. Check digits then decide whether
 * the result is trusted, so a correction can never make a misread field look valid on its own.
 */

const TO_DIGIT: Record<string, string> = {
  O: '0',
  Q: '0',
  D: '0',
  I: '1',
  L: '1',
  Z: '2',
  S: '5',
  G: '6',
  B: '8',
};

const TO_LETTER: Record<string, string> = {
  '0': 'O',
  '1': 'I',
  '2': 'Z',
  '5': 'S',
  '6': 'G',
  '8': 'B',
};

const FILLER_LOOKALIKES = /[«‹〈<]/g;

/** Uppercases, removes whitespace and maps filler look-alikes to `<`. */
export function normalizeMrzLine(raw: string): string {
  return raw.toUpperCase().replace(/\s+/g, '').replace(FILLER_LOOKALIKES, '<');
}

type Span = readonly [line: number, start: number, end: number];

/** TD1 positions that can only hold digits (0-based, end exclusive). */
const DIGIT_SPANS: readonly Span[] = [
  [0, 14, 15], // document number check digit (a filler there is left alone)
  [1, 0, 7], // birth date + check digit
  [1, 8, 15], // expiry date + check digit
  [1, 29, 30], // composite check digit
];

/** TD1 positions that can only hold letters or fillers. */
const LETTER_SPANS: readonly Span[] = [
  [0, 0, 5], // document code + issuing state
  [1, 7, 8], // sex
  [1, 15, 18], // nationality
];

function mapSpan(
  line: string,
  start: number,
  end: number,
  table: Record<string, string>
): string {
  const middle = [...line.slice(start, end)]
    .map((char) => table[char] ?? char)
    .join('');
  return line.slice(0, start) + middle + line.slice(end);
}

/** Corrects look-alike characters in fixed-class positions of three normalized TD1 lines. */
export function correctTd1(lines: readonly string[]): string[] {
  const corrected = [...lines];
  const apply = (spans: readonly Span[], table: Record<string, string>) => {
    for (const [index, start, end] of spans) {
      const line = corrected[index];
      if (line !== undefined) {
        corrected[index] = mapSpan(line, start, end, table);
      }
    }
  };
  apply(DIGIT_SPANS, TO_DIGIT);
  apply(LETTER_SPANS, TO_LETTER);
  return corrected;
}

/** Corrects a span that must hold only digits, such as the ID Number in optional data. */
export function correctDigits(value: string): string {
  return mapSpan(value, 0, value.length, TO_DIGIT);
}
