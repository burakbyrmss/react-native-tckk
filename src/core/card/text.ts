import { containsCenterOf, relativeTo, type Rect } from './geometry';

/** One line of text found by the platform's text recognizer, with its normalized box. */
export type TextLine = { text: string; box: Rect };

/**
 * Uppercases with Turkish rules (i → İ, ı → I), which `toUpperCase` does not apply and
 * `toLocaleUpperCase('tr')` does not apply reliably on every JavaScript engine.
 */
export function toTurkishUpperCase(value: string): string {
  return value.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
}

const FOLD: Record<string, string> = {
  Ç: 'C',
  Ğ: 'G',
  İ: 'I',
  Ö: 'O',
  Ş: 'S',
  Ü: 'U',
  Â: 'A',
  Î: 'I',
  Û: 'U',
};

/** Turkish uppercase with diacritics removed, the alphabet the MRZ uses (Ç → C, Ğ → G, ...). */
export function foldTurkish(value: string): string {
  return Array.from(toTurkishUpperCase(value), (c) => FOLD[c] ?? c).join('');
}

/** Keeps the lines whose center lies in `region`, with boxes made relative to it. */
export function linesInRegion(
  lines: readonly TextLine[],
  region: Rect
): TextLine[] {
  return lines
    .filter((line) => containsCenterOf(region, line.box))
    .map((line) => ({ text: line.text, box: relativeTo(line.box, region) }));
}
