/**
 * Turns an MRZ YYMMDD date into an ISO `YYYY-MM-DD` date, or null if it is not a real date.
 *
 * - Birth dates take the latest century that does not put them after `now`'s year.
 * - Expiry dates are always 20YY: every Identity Card was issued from 2017 on.
 */
export function parseMrzDate(
  yymmdd: string,
  kind: 'birth' | 'expiry',
  now: Date
): string | null {
  if (!/^[0-9]{6}$/.test(yymmdd)) {
    return null;
  }
  const yy = Number(yymmdd.slice(0, 2));
  const month = Number(yymmdd.slice(2, 4));
  const day = Number(yymmdd.slice(4, 6));

  const currentYy = now.getUTCFullYear() % 100;
  const year = kind === 'birth' && yy > currentYy ? 1900 + yy : 2000 + yy;

  return toIsoDate(year, month, day);
}

/** Formats a calendar date as ISO `YYYY-MM-DD`, or returns null if it does not exist. */
export function toIsoDate(
  year: number,
  month: number,
  day: number
): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}
