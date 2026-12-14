import { TckkError } from '../../core/errors';
import { concatBytes, fromHex, toHex } from '../bytes';
import type { ApduTransport } from '../transport';

/**
 * A scriptable, entirely synthetic smart card for testing chip code without hardware.
 * It understands only the commands the SDK sends and models the card's file system loosely.
 */
export type SimulatedChipConfig = {
  /** EF.DIR content; `records` makes it a linear record file instead of transparent. */
  efDir?: { transparent: string } | { records: string[] };
  efCardAccess?: string;
  /** AIDs (hex) that SELECT accepts. */
  applications?: string[];
  /** AIDs that reject SELECT with P2=0C (no FCI) and require P2=00. */
  requireFci?: string[];
  /** Whether EF.COM in the ICAO application needs authentication first. */
  icaoRequiresAuthentication?: boolean;
  /** Bytes returned by GET CHALLENGE. */
  challenge?: string;
  /** Throw NFC_TAG_LOST on this command number (1-based). */
  loseTagAtCommand?: number;
  /** Max READ BINARY chunk the card returns per command. */
  chunkSize?: number;
};

const ok = (data: Uint8Array = new Uint8Array(0)) =>
  concatBytes(data, Uint8Array.of(0x90, 0x00));
const sw = (value: number) => Uint8Array.of(value >> 8, value & 0xff);

export class SimulatedChip implements ApduTransport {
  readonly commands: string[] = [];
  private currentFile: number | null = null;
  private currentApplication: string | null = null;

  constructor(private readonly config: SimulatedChipConfig = {}) {}

  async transceive(command: Uint8Array): Promise<Uint8Array> {
    this.commands.push(toHex(command));
    if (this.commands.length === this.config.loseTagAtCommand) {
      throw new TckkError('NFC_TAG_LOST', 'Simulated tag loss.');
    }
    const [, ins = 0, p1 = 0, p2 = 0] = command;
    switch (ins) {
      case 0xa4:
        return this.select(command, p1, p2);
      case 0xb0:
        return this.readBinary(((p1 & 0x7f) << 8) | p2, command[4] ?? 0);
      case 0xb2:
        return this.readRecord(p1);
      case 0x84:
        return ok(fromHex(this.config.challenge ?? '0102030405060708'));
      default:
        return sw(0x6d00);
    }
  }

  private select(command: Uint8Array, p1: number, p2: number): Uint8Array {
    const data = command.slice(5, 5 + (command[4] ?? 0));
    if (p1 === 0x00) {
      this.currentApplication = null;
      this.currentFile = null;
      return ok();
    }
    if (p1 === 0x04) {
      const aid = toHex(data);
      if (!(this.config.applications ?? []).includes(aid)) return sw(0x6a82);
      if (p2 === 0x0c && (this.config.requireFci ?? []).includes(aid)) {
        return sw(0x6a86);
      }
      this.currentApplication = aid;
      this.currentFile = null;
      return ok(p2 === 0x00 ? fromHex('6F00') : undefined);
    }
    const fileId = ((data[0] ?? 0) << 8) | (data[1] ?? 0);
    if (this.fileContent(fileId) === null && !this.isRecordFile(fileId)) {
      return sw(0x6a82);
    }
    this.currentFile = fileId;
    return ok();
  }

  private isRecordFile(fileId: number): boolean {
    return (
      fileId === 0x2f00 &&
      this.currentApplication === null &&
      this.config.efDir !== undefined &&
      'records' in this.config.efDir
    );
  }

  private fileContent(fileId: number): Uint8Array | null {
    if (this.currentApplication === null) {
      if (
        fileId === 0x2f00 &&
        this.config.efDir &&
        'transparent' in this.config.efDir
      ) {
        return fromHex(this.config.efDir.transparent);
      }
      if (fileId === 0x011c && this.config.efCardAccess) {
        return fromHex(this.config.efCardAccess);
      }
      return null;
    }
    if (fileId === 0x011e) {
      return fromHex('600A5F0104303130375C024161');
    }
    return null;
  }

  private readBinary(offset: number, le: number): Uint8Array {
    if (this.currentFile === null) return sw(0x6986);
    if (this.isRecordFile(this.currentFile)) return sw(0x6981);
    if (
      this.currentFile === 0x011e &&
      this.config.icaoRequiresAuthentication !== false
    ) {
      return sw(0x6982);
    }
    const content = this.fileContent(this.currentFile)!;
    if (offset >= content.length) return sw(0x6b00);
    const max = Math.min(le === 0 ? 256 : le, this.config.chunkSize ?? 256);
    return ok(content.slice(offset, offset + max));
  }

  private readRecord(record: number): Uint8Array {
    const efDir = this.config.efDir;
    if (this.currentFile !== 0x2f00 || !efDir || !('records' in efDir)) {
      return sw(0x6981);
    }
    const content = efDir.records[record - 1];
    return content === undefined ? sw(0x6a83) : ok(fromHex(content));
  }
}
