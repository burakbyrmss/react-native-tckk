/**
 * Validates the structure and checksum of an ID Number (T.C. Kimlik No).
 *
 * Rules: 11 digits, the first is not 0, and
 * - digit 10 = ((d1 + d3 + d5 + d7 + d9) * 7 - (d2 + d4 + d6 + d8)) mod 10
 * - digit 11 = (d1 + ... + d10) mod 10
 *
 * A valid checksum does not mean the number belongs to anyone.
 */
export function validateIdNumber(value: string): boolean {
  if (!/^[1-9][0-9]{10}$/.test(value)) {
    return false;
  }
  return idNumberCheckDigits(value.slice(0, 9)) === value.slice(9);
}

/** The two check digits for the first nine digits of an ID Number. */
export function idNumberCheckDigits(firstNine: string): string {
  const digit = (i: number) => firstNine.charCodeAt(i) - 48;
  const odd = digit(0) + digit(2) + digit(4) + digit(6) + digit(8);
  const even = digit(1) + digit(3) + digit(5) + digit(7);
  const tenth = (((odd * 7 - even) % 10) + 10) % 10;
  const eleventh = (odd + even + tenth) % 10;
  return `${tenth}${eleventh}`;
}
