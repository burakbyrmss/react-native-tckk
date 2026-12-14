import { byteAt } from './bytes';

/** A BER-TLV data object (ISO/IEC 8825-1 subset used by smart cards). */
export type Tlv = {
  /** Tag bytes as one number, e.g. 0x61 or 0x5F1F. */
  tag: number;
  constructed: boolean;
  value: Uint8Array;
  /** Parsed children of a constructed object. */
  children: Tlv[];
};

type Header = {
  tag: number;
  constructed: boolean;
  headerLength: number;
  valueLength: number;
};

/** Reads the tag and length at the start of `bytes`. Throws on malformed or indefinite length. */
export function readTlvHeader(bytes: Uint8Array, offset = 0): Header {
  let position = offset;
  const first = byteAt(bytes, position++);
  let tag = first;
  if ((first & 0x1f) === 0x1f) {
    let next: number;
    do {
      next = byteAt(bytes, position++);
      tag = tag * 256 + next;
    } while (next & 0x80);
  }

  let valueLength = byteAt(bytes, position++);
  if (valueLength === 0x80) {
    throw new RangeError('Indefinite length is not supported.');
  }
  if (valueLength > 0x80) {
    const count = valueLength & 0x7f;
    if (count > 3) {
      throw new RangeError('Length field too long.');
    }
    valueLength = 0;
    for (let i = 0; i < count; i++) {
      valueLength = valueLength * 256 + byteAt(bytes, position++);
    }
  }
  return {
    tag,
    constructed: (first & 0x20) !== 0,
    headerLength: position - offset,
    valueLength,
  };
}

/** Parses a sequence of TLV objects, recursing into constructed ones. Skips 0x00/0xFF padding. */
export function parseTlv(bytes: Uint8Array): Tlv[] {
  const objects: Tlv[] = [];
  let offset = 0;
  while (offset < bytes.length) {
    const padding = byteAt(bytes, offset);
    if (padding === 0x00 || padding === 0xff) {
      offset++;
      continue;
    }
    const header = readTlvHeader(bytes, offset);
    const start = offset + header.headerLength;
    const end = start + header.valueLength;
    if (end > bytes.length) {
      throw new RangeError('TLV value runs past the end of the data.');
    }
    const value = bytes.slice(start, end);
    objects.push({
      tag: header.tag,
      constructed: header.constructed,
      value,
      children: header.constructed ? parseTlv(value) : [],
    });
    offset = end;
  }
  return objects;
}

/** Decodes a DER OBJECT IDENTIFIER value into dotted form. */
export function decodeOid(value: Uint8Array): string {
  const first = byteAt(value, 0);
  const root = first < 80 ? Math.floor(first / 40) : 2;
  const arcs = [root, first - root * 40];
  let arc = 0;
  for (let i = 1; i < value.length; i++) {
    const byte = byteAt(value, i);
    arc = arc * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) {
      arcs.push(arc);
      arc = 0;
    }
  }
  return arcs.join('.');
}

/** Decodes a small non-negative DER INTEGER. */
export function decodeUnsigned(value: Uint8Array): number {
  return value.reduce((n, byte) => n * 256 + byte, 0);
}
