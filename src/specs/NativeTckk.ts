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
