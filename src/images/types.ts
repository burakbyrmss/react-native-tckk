import type { Size } from '../core/card/geometry';
import type { TextLine } from '../core/card/text';

/** An upright JPEG in the SDK's capture folder. Delete them all with `clearCaptures()`. */
export type CapturedImage = {
  /** `file://` URI. */
  uri: string;
  width: number;
  height: number;
};

/** Text read from an image, with boxes normalized to it. */
export type RecognizedText = {
  imageSize: Size;
  lines: TextLine[];
  /** The platform recognizer cannot read Turkish characters reliably (see FrontSide). */
  diacriticsUnreliable: boolean;
};

export type CameraPermission = 'granted' | 'denied' | 'undetermined';

type NativeLine = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export function toRecognizedText(
  width: number,
  height: number,
  lines: readonly NativeLine[],
  turkishSupported: boolean
): RecognizedText {
  return {
    imageSize: { width, height },
    lines: lines.map(({ text, x, y, width: w, height: h }) => ({
      text,
      box: { x, y, width: w, height: h },
    })),
    diacriticsUnreliable: !turkishSupported,
  };
}

export function toCameraPermission(value: string): CameraPermission {
  return value === 'granted' || value === 'denied' ? value : 'undetermined';
}
