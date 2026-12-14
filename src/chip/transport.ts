/**
 * Sends one command APDU to the Chip and returns the full response, status word included.
 * Native code implements this and nothing more (docs/adr/0001).
 */
export interface ApduTransport {
  transceive(command: Uint8Array): Promise<Uint8Array>;
}
