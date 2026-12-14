import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { CameraView, type CameraViewHandle } from '../camera/CameraView';
import { mapViewRectToImage, type Size } from '../core/card/geometry';
import { isTckkError, type TckkError } from '../core/errors';
import {
  checkSelfieQuality,
  type SelfieQuality,
  type SelfieQualityThresholds,
} from '../core/selfie/qualityCheck';
import {
  initialSelfieState,
  selfieReducer,
} from '../core/selfie/selfieMachine';
import { detectFaces } from '../images/nativeImages';
import type { CapturedImage, FaceDetection } from '../images/types';
import { PermissionPrompt, ScreenButton, themedText } from '../ui/controls';
import { DEFAULT_CAPTURE_THEME, type CaptureTheme } from '../ui/theme';
import { useCameraPermission } from '../ui/useCameraPermission';
import { facesInRegion } from './checkSelfieImage';
import {
  SELFIE_STRINGS,
  type SelfieLocale,
  type SelfieStrings,
} from './strings';

/** What `SelfieCapture` returns. */
export type SelfieResult = {
  /** The Selfie: an upright photo in the SDK's capture folder (see `clearCaptures()`). */
  image: CapturedImage;
  /** The Quality Check of that photo. It passed. */
  quality: SelfieQuality;
};

/** Props of `SelfieCapture`. */
export type SelfieCaptureProps = {
  /** A photo passed the Quality Check. */
  onComplete: (result: SelfieResult) => void;
  /** The user tapped Cancel. */
  onCancel: () => void;
  /** The camera cannot be used. Permission refusals are shown on screen instead. */
  onError?: (error: TckkError) => void;
  /** Defaults to `tr`. */
  locale?: SelfieLocale;
  strings?: Partial<Omit<SelfieStrings, 'issues'>> & {
    issues?: Partial<SelfieStrings['issues']>;
  };
  theme?: Partial<CaptureTheme>;
  thresholds?: Partial<SelfieQualityThresholds>;
  style?: StyleProp<ViewStyle>;
};

/** The whole view: what a person sees is what is judged. */
const FULL_VIEW = { x: 0, y: 0, width: 1, height: 1 };

/**
 * A full-screen Selfie capture with the front camera. The photo is taken automatically once
 * live frames pass the Quality Check, and kept only if the photo itself passes too.
 * No face matching and no liveness: it only judges whether the photo is usable.
 */
export function SelfieCapture(props: SelfieCaptureProps) {
  const base = SELFIE_STRINGS[props.locale ?? 'tr'];
  const strings = {
    ...base,
    ...props.strings,
    issues: { ...base.issues, ...props.strings?.issues },
  };
  const theme = { ...DEFAULT_CAPTURE_THEME, ...props.theme };

  const [viewSize, setViewSize] = useState<Size | null>(null);
  const [state, dispatch] = useReducer(selfieReducer, initialSelfieState);
  const camera = useRef<CameraViewHandle>(null);
  const latestProps = useRef(props);
  latestProps.current = props;
  const viewRef = useRef<Size | null>(null);
  viewRef.current = viewSize;

  const reportError = useCallback((error: unknown) => {
    if (isTckkError(error)) {
      latestProps.current.onError?.(error);
    }
  }, []);
  const { permission, markDenied } = useCameraPermission(reportError);

  const judge = useCallback((detection: FaceDetection, view: Size) => {
    const region = mapViewRectToImage(FULL_VIEW, view, detection.imageSize);
    return checkSelfieQuality(
      facesInRegion(detection, region),
      latestProps.current.thresholds
    );
  }, []);

  const onFrameFaces = useCallback(
    (detection: FaceDetection) => {
      const view = viewRef.current;
      if (view) {
        dispatch({ type: 'frame', quality: judge(detection, view) });
      }
    },
    [judge]
  );

  // Take the photo once live frames pass, and check the photo itself.
  useEffect(() => {
    const view = viewRef.current;
    if (state.phase !== 'capturing' || !view) {
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const image = await camera.current!.capture();
        const quality = judge(await detectFaces(image.uri), view);
        if (cancelled) {
          return;
        }
        dispatch({ type: 'captured', quality });
        if (quality.passed) {
          latestProps.current.onComplete({ image, quality });
        }
      } catch (error) {
        if (!cancelled) {
          dispatch({ type: 'captureFailed' });
          if (isTckkError(error) && error.code !== 'CAPTURE_FAILED') {
            reportError(error);
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.phase, judge, reportError]);

  const onCameraError = useCallback(
    (error: TckkError) => {
      if (error.code === 'CAMERA_PERMISSION_DENIED') {
        markDenied();
      } else {
        reportError(error);
      }
    },
    [markDenied, reportError]
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewSize({ width, height });
  };

  const cancel = () => latestProps.current.onCancel();
  if (permission === 'denied' || permission === 'undetermined') {
    return (
      <PermissionPrompt
        title={strings.permissionTitle}
        body={strings.permissionBody}
        cancelLabel={strings.cancel}
        settingsLabel={strings.openSettings}
        onCancel={cancel}
        theme={theme}
        style={props.style}
      />
    );
  }

  const issue = state.live?.issues[0];
  const hint =
    state.phase === 'capturing' || state.phase === 'done'
      ? strings.holdStill
      : strings.issues[issue ?? 'noFace'];
  const passing = state.live?.passed === true || state.phase !== 'looking';

  return (
    <View style={[styles.root, props.style]} onLayout={onLayout}>
      {permission === 'granted' ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="front"
          active={state.phase !== 'done'}
          onFrameFaces={state.phase === 'looking' ? onFrameFaces : undefined}
          onError={onCameraError}
        />
      ) : null}
      {viewSize ? (
        <OvalGuide
          view={viewSize}
          color={passing ? theme.activeColor : theme.frameColor}
        />
      ) : null}
      <View style={styles.top}>
        <ScreenButton label={strings.cancel} onPress={cancel} theme={theme} />
      </View>
      <View style={styles.bottom}>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.hint, themedText(theme)]}
        >
          {hint}
        </Text>
      </View>
    </View>
  );
}

/** Where the face should go. It matches the Quality Check's default size and centering. */
function OvalGuide({ view, color }: { view: Size; color: string }) {
  const width = Math.min(view.width * 0.7, (view.height * 0.6) / 1.3);
  const height = width * 1.3;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.oval,
        {
          left: (view.width - width) / 2,
          top: (view.height - height) / 2,
          width,
          height,
          borderRadius: width / 2,
          borderColor: color,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  oval: { position: 'absolute', borderWidth: 4 },
  top: { position: 'absolute', top: 48, left: 16, flexDirection: 'row' },
  bottom: {
    position: 'absolute',
    bottom: 64,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  hint: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
});
