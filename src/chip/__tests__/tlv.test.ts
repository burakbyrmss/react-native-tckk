import { fromHex, toHex } from '../bytes';
import { decodeOid, decodeUnsigned, parseTlv, readTlvHeader } from '../tlv';

describe('readTlvHeader', () => {
  it.each([
    ['0102', { tag: 0x01, headerLength: 2, valueLength: 2 }],
    ['5F1F03', { tag: 0x5f1f, headerLength: 3, valueLength: 3 }],
    ['30810A', { tag: 0x30, headerLength: 3, valueLength: 10 }],
    ['7F61820123', { tag: 0x7f61, headerLength: 5, valueLength: 0x123 }],
  ])('%s', (hex, expected) => {
    expect(readTlvHeader(fromHex(hex))).toMatchObject(expected);
  });

  it.each(['3080', '3084FFFFFFFF', '5F', ''])('rejects %p', (hex) => {
    expect(() => readTlvHeader(fromHex(hex))).toThrow(RangeError);
  });
});

describe('parseTlv', () => {
  it('parses nested constructed objects and skips padding', () => {
    const [template, ...rest] = parseTlv(
      fromHex('00610A4F05A0000000015001410000')
    );
    expect(rest).toEqual([]);
    expect(template?.tag).toBe(0x61);
    expect(template?.constructed).toBe(true);
    expect(template?.children.map((c) => [c.tag, toHex(c.value)])).toEqual([
      [0x4f, 'A000000001'],
      [0x50, '41'],
    ]);
  });

  it('rejects a value that runs past the end', () => {
    expect(() => parseTlv(fromHex('0405AABB'))).toThrow(RangeError);
  });
});

describe('decodeOid', () => {
  it.each([
    ['04007F0007020204', '0.4.0.127.0.7.2.2.4'],
    ['678108010101', '2.23.136.1.1.1'],
    ['2A864886F70D', '1.2.840.113549'],
  ])('%s -> %s', (hex, dotted) => {
    expect(decodeOid(fromHex(hex))).toBe(dotted);
  });
});

describe('decodeUnsigned', () => {
  it('decodes big-endian integers', () => {
    expect(decodeUnsigned(fromHex('0D'))).toBe(13);
    expect(decodeUnsigned(fromHex('0100'))).toBe(256);
  });
});
