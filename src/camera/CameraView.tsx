import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentRef,
} from 'react';
import type { NativeSyntheticEvent, ViewProps } from 'react-native';
import { TckkError, type TckkErrorCode } from '../core/errors';
import {
  toFaceDetection,
  toRecognizedText,
  type CapturedImage,
  type FaceDetection,
  type RecognizedText,
} from '../images/types';
import NativeCameraView, {
  Commands,
  type CameraErrorEvent,
  type CapturedEvent,
  type FacesDetectedEvent,
  type TextRecognizedEvent,
} from '../specs/TckkCameraViewNativeComponent';

/** Props of `CameraView`. */
export type CameraViewProps = ViewProps & {
  /** Runs the camera while true. Defaults to true. */
  active?: boolean;
  facing?: 'back' | 'front';
  torch?: boolean;
  /**
   * Called with the text of live frames, a few times a second. Leaving it out turns live
   * text recognition off.
   */
  onFrameText?: (text: RecognizedText) => void;
  /**
   * Called with the faces in live frames, a few times a second. Ignored when `onFrameText`
   * is set; leaving both out turns live analysis off.
   */
  onFrameFaces?: (faces: FaceDetection) => void;
  /** The camera could not start or stopped working. */
  onError?: (error: TckkError) => void;
};

/** Methods of a `CameraView` ref. */
export type CameraViewHandle = {
  /** Takes an upright still photo with the same field of view as the preview. */
  capture(): Promise<CapturedImage>;
};

type Pending = {
  resolve: (image: CapturedImage) => void;
  reject: (error: TckkError) => void;
};

const KNOWN_CODES: ReadonlySet<string> = new Set<TckkErrorCode>([
  'CAMERA_PERMISSION_DENIED',
  'CAMERA_UNAVAILABLE',
  'CAPTURE_FAILED',
]);

/**
 * The SDK's camera preview (CameraX on Android, AVFoundation on iOS). The preview fills the
 * view and is centered, with the 4:3 field of view of the photos and frames it produces.
 * Portrait orientation only.
 */
export const CameraView = forwardRef<CameraViewHandle, CameraViewProps>(
  function TckkCameraView(
    { onFrameText, onFrameFaces, onError, active, facing, torch, ...viewProps },
    ref
  ) {
    const nativeRef = useRef<ComponentRef<typeof NativeCameraView>>(null);
    const pending = useRef<Pending | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        capture() {
          return new Promise<CapturedImage>((resolve, reject) => {
            const view = nativeRef.current;
            if (!view) {
              reject(
                new TckkError('CAPTURE_FAILED', 'The camera is not mounted.')
              );
              return;
            }
            pending.current?.reject(
              new TckkError(
                'CAPTURE_FAILED',
                'A newer capture replaced this one.'
              )
            );
            pending.current = { resolve, reject };
            Commands.capture(view);
          });
        },
      }),
      []
    );

    useEffect(
      () => () => {
        pending.current?.reject(
          new TckkError('CANCELLED', 'The camera was unmounted.')
        );
        pending.current = null;
      },
      []
    );

    const handleCaptured = useCallback(
      (event: NativeSyntheticEvent<CapturedEvent>) => {
        const { uri, width, height } = event.nativeEvent;
        pending.current?.resolve({ uri, width, height });
        pending.current = null;
      },
      []
    );

    const handleError = useCallback(
      (event: NativeSyntheticEvent<CameraErrorEvent>) => {
        const { code, message } = event.nativeEvent;
        const error = new TckkError(
          KNOWN_CODES.has(code) ? (code as TckkErrorCode) : 'NATIVE_FAILURE',
          message
        );
        if (code === 'CAPTURE_FAILED' && pending.current) {
          pending.current.reject(error);
          pending.current = null;
          return;
        }
        onError?.(error);
      },
      [onError]
    );

    const handleText = useCallback(
      (event: NativeSyntheticEvent<TextRecognizedEvent>) => {
        const { imageWidth, imageHeight, lines, turkishSupported } =
          event.nativeEvent;
        onFrameText?.(
          toRecognizedText(imageWidth, imageHeight, lines, turkishSupported)
        );
      },
      [onFrameText]
    );

    const handleFaces = useCallback(
      (event: NativeSyntheticEvent<FacesDetectedEvent>) => {
        const { imageWidth, imageHeight, faces, primaryLuma } =
          event.nativeEvent;
        onFrameFaces?.(
          toFaceDetection(imageWidth, imageHeight, faces, primaryLuma)
        );
      },
      [onFrameFaces]
    );

    return (
      <NativeCameraView
        {...viewProps}
        ref={nativeRef}
        active={active ?? true}
        facing={facing ?? 'back'}
        torch={torch ?? false}
        analyzer={onFrameText ? 'text' : onFrameFaces ? 'faces' : 'none'}
        onTextRecognized={handleText}
        onFacesDetected={handleFaces}
        onCaptured={handleCaptured}
        onCameraError={handleError}
      />
    );
  }
);
