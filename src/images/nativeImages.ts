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

export async function recognizeText(_uri: string): Promise<RecognizedText> {
  throw unsupported();
}

export async function detectFaces(_uri: string): Promise<FaceDetection> {
  throw unsupported();
}

export async function cropImage(
  _uri: string,
  _rect: Rect
): Promise<CapturedImage> {
  throw unsupported();
}

export async function clearCaptures(): Promise<void> {
  throw unsupported();
}

export async function getCameraPermission(): Promise<CameraPermission> {
  throw unsupported();
}

export async function requestCameraPermission(): Promise<CameraPermission> {
  throw unsupported();
}
