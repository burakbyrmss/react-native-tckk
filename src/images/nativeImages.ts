import type { Rect } from '../core/card/geometry';
import { TckkError } from '../core/errors';
import type {
  CameraPermission,
  CapturedImage,
  FaceDetection,
  RecognizedText,
} from './types';

const unsupported = () =>
  new TckkError(
    'UNSUPPORTED_PLATFORM',
    "'react-native-tckk' is only supported on Android and iOS."
  );

/** Recognizes the text in an image file on the device. Boxes are normalized to the image. */
export async function recognizeText(_uri: string): Promise<RecognizedText> {
  throw unsupported();
}

/**
 * Finds faces in an image file on the device, with head angles and a luma sample of the
 * largest face. Pass the result to `checkSelfieQuality` via `checkSelfieImage`.
 */
export async function detectFaces(_uri: string): Promise<FaceDetection> {
  throw unsupported();
}

/**
 * Crops an image file to a rectangle normalized to the image (0 to 1). The crop is saved
 * in the capture folder.
 */
export async function cropImage(
  _uri: string,
  _rect: Rect
): Promise<CapturedImage> {
  throw unsupported();
}

/** Deletes every photo the SDK saved in its capture folder. Call it once you are done with them. */
export async function clearCaptures(): Promise<void> {
  throw unsupported();
}

/** The camera permission, without asking for it. */
export async function getCameraPermission(): Promise<CameraPermission> {
  throw unsupported();
}

/** Asks for the camera permission if the user has not answered yet, then returns it. */
export async function requestCameraPermission(): Promise<CameraPermission> {
  throw unsupported();
}
