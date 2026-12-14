const WEIGHTS = [7, 3, 1] as const;

/** ICAO 9303 character value: digits 0-9, A-Z = 10-35, filler `<` = 0. */
function characterValue(char: string): number {
  const code = char.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 65 && code <= 90) return code - 55;
  return 0;
}

/** ICAO 9303 check digit (weights 7-3-1, modulo 10) of an MRZ field. */
export function computeCheckDigit(field: string): number {
  let sum = 0;
  for (let i = 0; i < field.length; i++) {
    sum += characterValue(field.charAt(i)) * WEIGHTS[i % 3]!;
  }
  return sum % 10;
}

/**
 * Whether `checkChar` is the correct check digit for `field`.
 * A filler check digit is accepted only for a field made entirely of fillers.
 */
export function isCheckDigitValid(field: string, checkChar: string): boolean {
  if (checkChar === '<') {
    return /^<*$/.test(field);
  }
  if (!/^[0-9]$/.test(checkChar)) {
    return false;
  }
  return computeCheckDigit(field) === Number(checkChar);
}
