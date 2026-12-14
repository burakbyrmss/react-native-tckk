import {
  codegenNativeCommands,
  codegenNativeComponent,
  type CodegenTypes,
  type HostComponent,
  type ViewProps,
} from 'react-native';
import type * as React from 'react';

export type TextRecognizedEvent = Readonly<{
  /** Size of the upright camera frame the lines were read from. */
  imageWidth: CodegenTypes.Int32;
  imageHeight: CodegenTypes.Int32;
  /** Boxes are normalized to the upright frame, origin top-left. Codegen needs the type inline. */
  lines: {
    text: string;
    x: CodegenTypes.Double;
    y: CodegenTypes.Double;
    width: CodegenTypes.Double;
    height: CodegenTypes.Double;
  }[];
  /** The recognizer can read Turkish characters. */
  turkishSupported: boolean;
}>;

export type FacesDetectedEvent = Readonly<{
  /** Size of the upright camera frame. */
  imageWidth: CodegenTypes.Int32;
  imageHeight: CodegenTypes.Int32;
  /** Boxes normalized to the upright frame; angles in degrees; captureQuality -1 when absent. */
  faces: {
    x: CodegenTypes.Double;
    y: CodegenTypes.Double;
    width: CodegenTypes.Double;
    height: CodegenTypes.Double;
    yaw: CodegenTypes.Double;
    pitch: CodegenTypes.Double;
    roll: CodegenTypes.Double;
    captureQuality: CodegenTypes.Double;
  }[];
  /** 64 x 64 luma grid (0-255, row by row) of the largest face; empty without a face. */
  primaryLuma: CodegenTypes.Int32[];
}>;

export type CapturedEvent = Readonly<{
  /** `file://` URI of an upright JPEG in the SDK's capture folder. */
  uri: string;
  width: CodegenTypes.Int32;
  height: CodegenTypes.Int32;
}>;

export type CameraErrorEvent = Readonly<{
  code: string;
  message: string;
}>;

export interface NativeProps extends ViewProps {
  /** Runs the camera while true. */
  active?: CodegenTypes.WithDefault<boolean, true>;
  facing?: CodegenTypes.WithDefault<'back' | 'front', 'back'>;
  /** What to look for in live frames: text (`onTextRecognized`) or faces (`onFacesDetected`). */
  analyzer?: CodegenTypes.WithDefault<'none' | 'text' | 'faces', 'none'>;
  torch?: CodegenTypes.WithDefault<boolean, false>;
  onTextRecognized?: CodegenTypes.DirectEventHandler<TextRecognizedEvent>;
  onFacesDetected?: CodegenTypes.DirectEventHandler<FacesDetectedEvent>;
  onCaptured?: CodegenTypes.DirectEventHandler<CapturedEvent>;
  onCameraError?: CodegenTypes.DirectEventHandler<CameraErrorEvent>;
}

interface NativeCommands {
  /** Takes a still photo; the result arrives as `onCaptured` or `onCameraError`. */
  capture: (viewRef: React.ComponentRef<HostComponent<NativeProps>>) => void;
}

export const Commands = codegenNativeCommands<NativeCommands>({
  supportedCommands: ['capture'],
});

export default codegenNativeComponent<NativeProps>('TckkCameraView');
