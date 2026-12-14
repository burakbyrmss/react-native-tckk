import {
  describeStatusWord,
  getChallenge,
  parseResponse,
  readBinary,
  readRecord,
  selectApplication,
  selectFile,
  selectMasterFile,
  statusWordHex,
} from '../apdu';
import { fromHex, toHex } from '../bytes';

describe('command APDUs', () => {
  it.each([
    ['SELECT MF', selectMasterFile(), '00A4000C023F00'],
    ['SELECT EF.CardAccess', selectFile(0x011c), '00A4020C02011C'],
    [
      'SELECT AID without FCI',
      selectApplication(fromHex('A0000002471001'), false),
      '00A4040C07A0000002471001',
    ],
    [
      'SELECT AID with FCI',
      selectApplication(fromHex('A0000002471001'), true),
      '00A4040007A000000247100100',
    ],
    ['READ BINARY', readBinary(0x0123, 0x20), '00B0012320'],
    ['READ RECORD', readRecord(2), '00B2020400'],
    ['GET CHALLENGE', getChallenge(), '0084000008'],
  ])('%s', (_, command, hex) => {
    expect(toHex(command)).toBe(hex);
  });
});

describe('parseResponse', () => {
  it('splits data and status word', () => {
    const response = parseResponse(fromHex('AABB9000'));
    expect(toHex(response.data)).toBe('AABB');
    expect(response.sw).toBe(0x9000);
  });

  it('rejects a response without status word', () => {
    expect(() => parseResponse(fromHex('90'))).toThrow(RangeError);
  });
});

describe('status words', () => {
  it.each([
    [0x9000, '9000', 'success'],
    [0x6982, '6982', 'security status not satisfied'],
    [0x6110, '6110', 'success, 16 more bytes'],
    [0x6c08, '6C08', 'wrong Le, exact length 8'],
    [0x6f00, '6F00', 'unknown'],
  ])('%i', (sw, hex, meaning) => {
    expect(statusWordHex(sw)).toBe(hex);
    expect(describeStatusWord(sw)).toBe(meaning);
  });
});

describe('fromHex', () => {
  it('rejects odd-length or non-hex input', () => {
    expect(() => fromHex('ABC')).toThrow();
    expect(() => fromHex('ZZ')).toThrow();
  });
});
