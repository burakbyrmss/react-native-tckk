import type { Rect } from '../core/card/geometry';
import { fromNativeError } from '../core/errors';
import NativeTckk from '../specs/NativeTckk';
import {
  toCameraPermission,
  toFaceDetection,
  toRecognizedText,
  type CameraPermission,
  type CapturedImage,
  type FaceDetection,
  type RecognizedText,
} from './types';

/** Reads text from an image file, on device. */
export async function recognizeText(uri: string): Promise<RecognizedText> {
  try {
    const result = await NativeTckk.recognizeText(uri);
    return toRecognizedText(
      result.width,
      result.height,
      result.lines,
      result.turkishSupported
    );
  } catch (error) {
    throw fromNativeError(error, 'Could not read text from the image.');
  }
}

/** Finds faces in an image file, on device. */
export async function detectFaces(uri: string): Promise<FaceDetection> {
  try {
    const result = await NativeTckk.detectFaces(uri);
    return toFaceDetection(
      result.width,
      result.height,
      result.faces,
      result.primaryLuma
    );
  } catch (error) {
    throw fromNativeError(error, 'Could not detect faces in the image.');
  }
}

/** Crops an image to a normalized rect; the result is saved in the capture folder. */
export async function cropImage(
  uri: string,
  rect: Rect
): Promise<CapturedImage> {
  try {
    return await NativeTckk.cropImage(uri, rect);
  } catch (error) {
    throw fromNativeError(error, 'Could not crop the image.');
  }
}

/** Deletes every image the SDK has captured or cropped. */
export async function clearCaptures(): Promise<void> {
  try {
    await NativeTckk.clearCaptures();
  } catch (error) {
    throw fromNativeError(error, 'Could not delete captured images.');
  }
}

/**
 * The camera permission. On Android it is `undetermined` until granted, because Android
 * only tells a permanent refusal apart by asking.
 */
export async function getCameraPermission(): Promise<CameraPermission> {
  try {
    return toCameraPermission(await NativeTckk.getCameraPermission());
  } catch (error) {
    throw fromNativeError(error, 'Could not read the camera permission.');
  }
}

/** Asks for the camera permission when the system still allows asking. */
export async function requestCameraPermission(): Promise<CameraPermission> {
  try {
    return toCameraPermission(await NativeTckk.requestCameraPermission());
  } catch (error) {
    throw fromNativeError(error, 'Could not ask for the camera permission.');
  }
}
