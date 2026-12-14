import { normalizeMrzLine } from '../mrz/ocrCorrection';
import {
  parseMrz,
  type IdentityCardMrz,
  type ParseMrzOptions,
} from '../mrz/parseMrz';
import { TD1_LINE_LENGTH } from '../mrz/td1';
import type { TextLine } from './text';

const MRZ_CHARS = /^[0-9A-Z<]+$/;
/** How many trailing fillers a recognizer may drop from an MRZ line before we give up on it. */
const MAX_MISSING_FILLERS = 3;

const centerY = (line: TextLine) => line.box.y + line.box.height / 2;

/**
 * Joins recognizer lines that sit on the same row, left to right, and returns the rows top
 * to bottom. Recognizers often split one MRZ line into several pieces.
 */
export function textRows(lines: readonly TextLine[]): string[] {
  const rows: TextLine[][] = [];
  for (const line of [...lines].sort((a, b) => centerY(a) - centerY(b))) {
    const row = rows[rows.length - 1];
    const first = row?.[0];
    if (
      row &&
      first &&
      Math.abs(centerY(line) - centerY(first)) <
        Math.min(first.box.height, line.box.height) / 2
    ) {
      row.push(line);
    } else {
      rows.push([line]);
    }
  }
  return rows.map((row) =>
    [...row]
      .sort((a, b) => a.box.x - b.box.x)
      .map((line) => line.text)
      .join('')
  );
}

/** Normalizes a row to a 30-character MRZ line, or returns null when it cannot be one. */
export function fitMrzLine(raw: string): string | null {
  const line = normalizeMrzLine(raw);
  if (!MRZ_CHARS.test(line)) {
    return null;
  }
  if (line.length > TD1_LINE_LENGTH) {
    const extra = line.slice(TD1_LINE_LENGTH);
    return /^<+$/.test(extra) ? line.slice(0, TD1_LINE_LENGTH) : null;
  }
  // Only restore fillers the recognizer dropped from a run of fillers at the end.
  if (
    line.length < TD1_LINE_LENGTH &&
    (TD1_LINE_LENGTH - line.length > MAX_MISSING_FILLERS || !line.endsWith('<'))
  ) {
    return null;
  }
  return line.padEnd(TD1_LINE_LENGTH, '<');
}

function tryParseMrz(
  lines: string[],
  options: ParseMrzOptions
): IdentityCardMrz | null {
  try {
    return parseMrz(lines, options);
  } catch {
    // Not a TD1 MRZ (for example a sex character that is not M, F, X or <).
    return null;
  }
}

/**
 * Looks for three consecutive rows that form a valid Identity Card MRZ.
 * Returns null unless every check digit passes: an MRZ that fails a check is never returned.
 */
export function findValidMrz(
  lines: readonly TextLine[],
  options: ParseMrzOptions = {}
): IdentityCardMrz | null {
  const rows = textRows(lines).map(fitMrzLine);
  for (let start = 0; start + 3 <= rows.length; start++) {
    const candidate = rows.slice(start, start + 3);
    if (candidate.every((row): row is string => row !== null)) {
      const mrz = tryParseMrz(candidate, options);
      if (mrz?.valid) {
        return mrz;
      }
    }
  }
  return null;
}
