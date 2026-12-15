/**
 * Every failure the SDK reports. Codes are added as capabilities land;
 * messages must never contain values read from an Identity Card.
 */
export type TckkErrorCode =
  | 'UNSUPPORTED_PLATFORM'
  | 'NATIVE_FAILURE'
  | 'MRZ_FORMAT_INVALID'
  | 'CANCELLED'
  | 'NFC_UNAVAILABLE'
  | 'NFC_DISABLED'
  | 'NFC_SESSION_BUSY'
  | 'NFC_TIMEOUT'
  | 'NFC_TAG_LOST'
  | 'NFC_UNSUPPORTED_TAG'
  | 'CAMERA_PERMISSION_DENIED'
  | 'CAMERA_UNAVAILABLE'
  | 'CAPTURE_FAILED'
  | 'IMAGE_UNREADABLE';

const NATIVE_CODES: ReadonlySet<string> = new Set<TckkErrorCode>([
  'CANCELLED',
  'NFC_UNAVAILABLE',
  'NFC_DISABLED',
  'NFC_SESSION_BUSY',
  'NFC_TIMEOUT',
  'NFC_TAG_LOST',
  'NFC_UNSUPPORTED_TAG',
  'CAMERA_PERMISSION_DENIED',
  'CAMERA_UNAVAILABLE',
  'CAPTURE_FAILED',
  'IMAGE_UNREADABLE',
]);

/**
 * Every error the SDK throws or reports. Switch on `code`; `message` is for developers and
 * never contains identity data.
 */
export class TckkError extends Error {
  readonly code: TckkErrorCode;

  constructor(code: TckkErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TckkError';
    this.code = code;
  }
}

/** True when `value` is an error from this SDK. */
export function isTckkError(value: unknown): value is TckkError {
  return value instanceof TckkError;
}

/** Converts a native promise rejection, whose `code` is set by Kotlin or Swift, to a TckkError. */
export function fromNativeError(error: unknown, message: string): TckkError {
  const nativeCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const code = NATIVE_CODES.has(nativeCode)
    ? (nativeCode as TckkErrorCode)
    : 'NATIVE_FAILURE';
  return new TckkError(code, message, { cause: error });
}
