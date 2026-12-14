import { TurboModuleRegistry, type TurboModule } from 'react-native';

export type NativeDeviceCapabilities = {
  nfcSupported: boolean;
  nfcEnabled: boolean;
  cameraAvailable: boolean;
};

export type NativeTextLine = {
  text: string;
  /** Normalized to the upright image, origin top-left. */
  x: number;
  y: number;
  width: number;
  height: number;
};

export type NativeRecognizedText = {
  /** Size of the upright image. */
  width: number;
  height: number;
  lines: NativeTextLine[];
  /** The recognizer can read Turkish characters. */
  turkishSupported: boolean;
};

export type NativeFace = {
  /** Normalized to the upright image, origin top-left. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Degrees. */
  yaw: number;
  pitch: number;
  roll: number;
  /** Apple Vision's capture quality (0-1); -1 where the platform has none. */
  captureQuality: number;
};

export type NativeDetectedFaces = {
  width: number;
  height: number;
  faces: NativeFace[];
  /** 64 x 64 luma grid (0-255, row by row) of the largest face; empty without a face. */
  primaryLuma: number[];
};

export type NativeRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type NativeImage = {
  /** `file://` URI of an upright JPEG in the SDK's capture folder. */
  uri: string;
  width: number;
  height: number;
};

export interface Spec extends TurboModule {
  getDeviceCapabilities(): Promise<NativeDeviceCapabilities>;
  /** Reads text from an image file, on device. */
  recognizeText(uri: string): Promise<NativeRecognizedText>;
  /** Finds faces in an image file, on device. */
  detectFaces(uri: string): Promise<NativeDetectedFaces>;
  /** Crops an image to a normalized rect and saves it in the capture folder. */
  cropImage(uri: string, rect: NativeRect): Promise<NativeImage>;
  /** Deletes every file in the SDK's capture folder. */
  clearCaptures(): Promise<void>;
  /** `granted`, `denied` or `undetermined`. */
  getCameraPermission(): Promise<string>;
  /** Asks for the camera permission if undetermined; resolves like `getCameraPermission`. */
  requestCameraPermission(): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Tckk');
