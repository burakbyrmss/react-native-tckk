import { byteAt } from './bytes';

/** ISO/IEC 7816-4 command APDUs used by the SDK. Le 0x00 means "up to 256 bytes". */

export function selectMasterFile(): Uint8Array {
  return Uint8Array.of(0x00, 0xa4, 0x00, 0x0c, 0x02, 0x3f, 0x00);
}

/** SELECT an elementary file by its 2-byte identifier under the current DF, no FCI. */
export function selectFile(fileId: number): Uint8Array {
  return Uint8Array.of(
    0x00,
    0xa4,
    0x02,
    0x0c,
    0x02,
    fileId >> 8,
    fileId & 0xff
  );
}

/** SELECT an application by AID, with or without returning the FCI. */
export function selectApplication(
  aid: Uint8Array,
  returnFci: boolean
): Uint8Array {
  const header = [0x00, 0xa4, 0x04, returnFci ? 0x00 : 0x0c, aid.length];
  return Uint8Array.of(...header, ...aid, ...(returnFci ? [0x00] : []));
}

export function readBinary(offset: number, length: number): Uint8Array {
  return Uint8Array.of(0x00, 0xb0, (offset >> 8) & 0x7f, offset & 0xff, length);
}

/** READ RECORD by record number in the currently selected EF. */
export function readRecord(recordNumber: number): Uint8Array {
  return Uint8Array.of(0x00, 0xb2, recordNumber, 0x04, 0x00);
}

export function getChallenge(): Uint8Array {
  return Uint8Array.of(0x00, 0x84, 0x00, 0x00, 0x08);
}

export type ResponseApdu = {
  data: Uint8Array;
  /** Status word SW1SW2, e.g. 0x9000. */
  sw: number;
};

export function parseResponse(raw: Uint8Array): ResponseApdu {
  if (raw.length < 2) {
    throw new RangeError('A response APDU has at least two status bytes.');
  }
  const sw1 = byteAt(raw, raw.length - 2);
  const sw2 = byteAt(raw, raw.length - 1);
  return { data: raw.slice(0, raw.length - 2), sw: (sw1 << 8) | sw2 };
}

export const SW_OK = 0x9000;

const STATUS_WORDS: Record<number, string> = {
  0x9000: 'success',
  0x6282: 'end of file reached before Le bytes',
  0x6700: 'wrong length',
  0x6981: 'command incompatible with file structure',
  0x6982: 'security status not satisfied',
  0x6985: 'conditions of use not satisfied',
  0x6986: 'command not allowed (no current EF)',
  0x6a82: 'file or application not found',
  0x6a83: 'record not found',
  0x6a86: 'incorrect parameters P1-P2',
  0x6a87: 'Lc inconsistent with P1-P2',
  0x6a88: 'referenced data not found',
  0x6b00: 'wrong parameters (offset outside EF)',
  0x6d00: 'instruction not supported',
  0x6e00: 'class not supported',
};

export function statusWordHex(sw: number): string {
  return sw.toString(16).toUpperCase().padStart(4, '0');
}

export function describeStatusWord(sw: number): string {
  const known = STATUS_WORDS[sw];
  if (known) return known;
  if ((sw & 0xff00) === 0x6100) return `success, ${sw & 0xff} more bytes`;
  if ((sw & 0xff00) === 0x6c00) return `wrong Le, exact length ${sw & 0xff}`;
  return 'unknown';
}
