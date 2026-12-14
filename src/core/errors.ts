/**
 * Every failure the SDK reports. Codes are added as capabilities land;
 * messages must never contain values read from an Identity Card.
 */
export type TckkErrorCode = 'UNSUPPORTED_PLATFORM' | 'NATIVE_FAILURE';

export class TckkError extends Error {
  readonly code: TckkErrorCode;

  constructor(code: TckkErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TckkError';
    this.code = code;
  }
}

export function isTckkError(value: unknown): value is TckkError {
  return value instanceof TckkError;
}
