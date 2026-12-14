import fc from 'fast-check';
import { idNumberCheckDigits, validateIdNumber } from '../idNumber';
import { SYNTHETIC_ID_NUMBER } from '../mrz/__fixtures__/buildTd1';

/** Random checksum-valid ID Numbers, generated in memory only. */
const validIdNumber = fc
  .tuple(
    fc.integer({ min: 1, max: 9 }),
    fc.array(fc.integer({ min: 0, max: 9 }), { minLength: 8, maxLength: 8 })
  )
  .map(([first, rest]) => {
    const firstNine = `${first}${rest.join('')}`;
    return firstNine + idNumberCheckDigits(firstNine);
  });

describe('validateIdNumber', () => {
  it('accepts the synthetic fixture number', () => {
    expect(validateIdNumber(SYNTHETIC_ID_NUMBER)).toBe(true);
  });

  it.each([
    ['too short', '1000000014'],
    ['too long', '100000001460'],
    ['leading zero', '00000000146'],
    ['letters', '1000000014A'],
    ['spaces', '10000 000146'],
    ['wrong tenth digit', '10000000156'],
    ['wrong eleventh digit', '10000000147'],
    ['empty', ''],
  ])('rejects %s', (_, value) => {
    expect(validateIdNumber(value)).toBe(false);
  });

  it('accepts every number built with the checksum rules', () => {
    fc.assert(fc.property(validIdNumber, (id) => validateIdNumber(id)));
  });

  it('rejects every single-digit substitution of a valid number', () => {
    fc.assert(
      fc.property(
        validIdNumber,
        fc.integer({ min: 0, max: 10 }),
        fc.integer({ min: 1, max: 9 }),
        (id, position, delta) => {
          const changed = (Number(id.charAt(position)) + delta) % 10;
          const mutated =
            id.slice(0, position) + changed + id.slice(position + 1);
          return !validateIdNumber(mutated);
        }
      )
    );
  });
});
