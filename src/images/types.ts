import type { Size } from '../core/card/geometry';
import type { TextLine } from '../core/card/text';
import type { DetectedFace } from '../core/selfie/qualityCheck';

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

/** Faces found in an image, with boxes normalized to it. */
export type FaceDetection = {
  imageSize: Size;
  faces: DetectedFace[];
  /** 64 x 64 luma grid of the largest face, or null without a face. */
  primaryLuma: number[] | null;
};

type NativeFace = {
  x: number;
  y: number;
  width: number;
  height: number;
  yaw: number;
  pitch: number;
  roll: number;
  captureQuality: number;
};

export function toFaceDetection(
  width: number,
  height: number,
  faces: readonly NativeFace[],
  primaryLuma: readonly number[]
): FaceDetection {
  return {
    imageSize: { width, height },
    faces: faces.map((face) => ({
      box: { x: face.x, y: face.y, width: face.width, height: face.height },
      yaw: face.yaw,
      pitch: face.pitch,
      roll: face.roll,
      captureQuality: face.captureQuality < 0 ? null : face.captureQuality,
    })),
    primaryLuma: primaryLuma.length > 0 ? [...primaryLuma] : null,
  };
}

/** The camera permission. `undetermined` means the user has not been asked yet. */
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
