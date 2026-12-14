import { computeCheckDigit, isCheckDigitValid } from '../checkDigit';

describe('computeCheckDigit', () => {
  // Fields from the ICAO 9303 Part 5 TD1 specimen (fictional state UTO).
  it.each([
    ['D23145890', 7],
    ['740812', 2],
    ['120415', 9],
    ['<<<<<<<<<', 0],
  ])('%s -> %i', (field, digit) => {
    expect(computeCheckDigit(field)).toBe(digit);
  });
});

describe('isCheckDigitValid', () => {
  it('accepts the correct digit and rejects others', () => {
    expect(isCheckDigitValid('740812', '2')).toBe(true);
    expect(isCheckDigitValid('740812', '3')).toBe(false);
  });

  it('accepts a filler check digit only for an all-filler field', () => {
    expect(isCheckDigitValid('<<<<<<', '<')).toBe(true);
    expect(isCheckDigitValid('740812', '<')).toBe(false);
  });

  it('rejects a non-digit check character', () => {
    expect(isCheckDigitValid('740812', 'Z')).toBe(false);
  });
});
