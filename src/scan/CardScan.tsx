import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { CameraView, type CameraViewHandle } from '../camera/CameraView';
import {
  cardScanReducer,
  initialCardScanState,
} from '../core/card/cardScanMachine';
import { findValidMrz } from '../core/card/findMrz';
import { parseFrontSide } from '../core/card/frontSide';
import {
  absoluteIn,
  CARD_PORTRAIT_REGION,
  expandRect,
  guideFrame,
  mapViewRectToImage,
  type Rect,
  type Size,
} from '../core/card/geometry';
import { combineCardSides, type IdentityCard } from '../core/card/identityCard';
import { linesInRegion } from '../core/card/text';
import { isTckkError, type TckkError } from '../core/errors';
import {
  cropImage,
  getCameraPermission,
  recognizeText,
  requestCameraPermission,
} from '../images/nativeImages';
import type {
  CameraPermission,
  CapturedImage,
  RecognizedText,
} from '../images/types';
import {
  CARD_SCAN_STRINGS,
  type CardScanLocale,
  type CardScanStrings,
} from './strings';
import { DEFAULT_CARD_SCAN_THEME, type CardScanTheme } from './theme';

export type CardScanImages = {
  /** The Front Side, cropped to the guide frame. */
  frontSide: CapturedImage;
  /** The Back Side, cropped to the guide frame. */
  backSide: CapturedImage;
  /** The Card Portrait, cropped from the Front Side. */
  cardPortrait: CapturedImage;
};

export type CardScanResult = {
  card: IdentityCard;
  /** Files in the SDK's capture folder: delete them with `clearCaptures()` when done. */
  images: CardScanImages;
};

export type CardScanProps = {
  onComplete: (result: CardScanResult) => void;
  onCancel: () => void;
  /** The camera cannot be used. Permission refusals are shown on screen instead. */
  onError?: (error: TckkError) => void;
  /** Defaults to `tr`. */
  locale?: CardScanLocale;
  strings?: Partial<CardScanStrings>;
  theme?: Partial<CardScanTheme>;
  style?: StyleProp<ViewStyle>;
};

/** Text just outside the guide frame still counts: hands are rarely exact. */
const TEXT_MARGIN = 0.08;

/** Errors that only mean "try that capture again". */
const RETRYABLE: ReadonlySet<string> = new Set([
  'CAPTURE_FAILED',
  'IMAGE_UNREADABLE',
  'CANCELLED',
]);

/**
 * A full-screen, guided Card Scan: the Front Side first, then the Back Side. Each side is
 * captured automatically once it reads well; the result combines both (see IdentityCard).
 * Everything happens on the device.
 */
export function CardScan(props: CardScanProps) {
  const strings = {
    ...CARD_SCAN_STRINGS[props.locale ?? 'tr'],
    ...props.strings,
  };
  const theme = { ...DEFAULT_CARD_SCAN_THEME, ...props.theme };

  const [permission, setPermission] = useState<CameraPermission | 'checking'>(
    'checking'
  );
  const [viewSize, setViewSize] = useState<Size | null>(null);
  const [torch, setTorch] = useState(false);
  const [state, dispatch] = useReducer(cardScanReducer, initialCardScanState);

  const camera = useRef<CameraViewHandle>(null);
  const images = useRef<Partial<CardScanImages>>({});
  const latestProps = useRef(props);
  latestProps.current = props;
  const layout = useRef<{ view: Size; guide: Rect } | null>(null);
  layout.current = viewSize
    ? { view: viewSize, guide: guideFrame(viewSize) }
    : null;

  const reportError = useCallback((error: unknown) => {
    if (isTckkError(error)) {
      latestProps.current.onError?.(error);
    }
  }, []);

  // Ask for the camera, and check again when the user comes back from Settings.
  useEffect(() => {
    let mounted = true;
    const update = (next: CameraPermission) => mounted && setPermission(next);
    requestCameraPermission()
      .then(update)
      .catch((error) => {
        update('denied');
        reportError(error);
      });
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        getCameraPermission()
          .then((next) => next === 'granted' && update(next))
          .catch(reportError);
      }
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [reportError]);

  const onFrameText = useCallback(
    (text: RecognizedText) => {
      const current = layout.current;
      if (!current) {
        return;
      }
      const region = expandRect(
        mapViewRectToImage(current.guide, current.view, text.imageSize),
        TEXT_MARGIN
      );
      const lines = linesInRegion(text.lines, region);
      if (state.phase === 'front') {
        dispatch({
          type: 'frontFrame',
          front: parseFrontSide(lines, {
            diacriticsUnreliable: text.diacriticsUnreliable,
          }),
        });
      } else if (state.phase === 'back') {
        dispatch({ type: 'backFrame', mrz: findValidMrz(lines) });
      }
    },
    [state.phase]
  );

  // Capture a side once it reads well.
  useEffect(() => {
    const side =
      state.phase === 'capturingFront'
        ? 'front'
        : state.phase === 'capturingBack'
          ? 'back'
          : null;
    const current = layout.current;
    if (!side || !current) {
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const photo = await camera.current!.capture();
        const cardRect = mapViewRectToImage(current.guide, current.view, photo);
        if (side === 'back') {
          const backSide = await cropImage(photo.uri, cardRect);
          if (!cancelled) {
            images.current.backSide = backSide;
            dispatch({ type: 'backCaptured' });
          }
          return;
        }
        const [text, frontSide, cardPortrait] = await Promise.all([
          recognizeText(photo.uri),
          cropImage(photo.uri, cardRect),
          cropImage(photo.uri, absoluteIn(CARD_PORTRAIT_REGION, cardRect)),
        ]);
        if (!cancelled) {
          images.current.frontSide = frontSide;
          images.current.cardPortrait = cardPortrait;
          const lines = linesInRegion(
            text.lines,
            expandRect(cardRect, TEXT_MARGIN)
          );
          dispatch({
            type: 'frontCaptured',
            front: parseFrontSide(lines, {
              diacriticsUnreliable: text.diacriticsUnreliable,
            }),
          });
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        dispatch({ type: 'captureFailed' });
        if (!isTckkError(error) || !RETRYABLE.has(error.code)) {
          reportError(error);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.phase, reportError]);

  useEffect(() => {
    const { frontSide, backSide, cardPortrait } = images.current;
    if (
      state.phase === 'done' &&
      state.front &&
      state.mrz &&
      frontSide &&
      backSide &&
      cardPortrait
    ) {
      latestProps.current.onComplete({
        card: combineCardSides(state.front, state.mrz),
        images: { frontSide, backSide, cardPortrait },
      });
    }
  }, [state]);

  const onCameraError = useCallback(
    (error: TckkError) => {
      if (error.code === 'CAMERA_PERMISSION_DENIED') {
        setPermission('denied');
      } else {
        reportError(error);
      }
    },
    [reportError]
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewSize({ width, height });
  };

  const font: TextStyle | null = theme.fontFamily
    ? { fontFamily: theme.fontFamily }
    : null;
  const textStyle = [{ color: theme.textColor }, font];
  const buttonStyle = { backgroundColor: theme.buttonColor };
  const buttonTextStyle = [
    styles.buttonText,
    { color: theme.buttonTextColor },
    font,
  ];

  const capturing =
    state.phase === 'capturingFront' || state.phase === 'capturingBack';
  const onBack = state.phase === 'back' || state.phase === 'capturingBack';
  const cancelButton = (
    <Pressable
      accessibilityRole="button"
      onPress={() => latestProps.current.onCancel()}
      style={[styles.button, buttonStyle]}
    >
      <Text style={buttonTextStyle}>{strings.cancel}</Text>
    </Pressable>
  );

  if (permission === 'denied' || permission === 'undetermined') {
    return (
      <View style={[styles.root, styles.centered, props.style]}>
        <Text style={[styles.title, textStyle]}>{strings.permissionTitle}</Text>
        <Text style={[styles.body, textStyle]}>{strings.permissionBody}</Text>
        <View style={styles.row}>
          {cancelButton}
          <Pressable
            accessibilityRole="button"
            onPress={() => Linking.openSettings()}
            style={[styles.button, buttonStyle]}
          >
            <Text style={buttonTextStyle}>{strings.openSettings}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const guide = layout.current?.guide;
  return (
    <View style={[styles.root, props.style]} onLayout={onLayout}>
      {permission === 'granted' ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          active={state.phase !== 'done'}
          torch={torch}
          onFrameText={
            state.phase === 'front' || state.phase === 'back'
              ? onFrameText
              : undefined
          }
          onError={onCameraError}
        />
      ) : null}
      {guide && viewSize ? (
        <GuideOverlay
          guide={guide}
          view={viewSize}
          theme={theme}
          highlighted={capturing}
        />
      ) : null}
      <View style={styles.top}>
        {cancelButton}
        <Text style={[styles.step, textStyle]}>
          {onBack ? strings.backStep : strings.frontStep}
        </Text>
      </View>
      <View style={styles.bottom}>
        <Text accessibilityLiveRegion="polite" style={[styles.body, textStyle]}>
          {capturing
            ? strings.holdStill
            : onBack
              ? strings.backHint
              : strings.frontHint}
        </Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: torch }}
          onPress={() => setTorch((on) => !on)}
          style={[styles.button, buttonStyle]}
        >
          <Text style={buttonTextStyle}>{strings.torch}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function GuideOverlay({
  guide,
  view,
  theme,
  highlighted,
}: {
  guide: Rect;
  view: Size;
  theme: CardScanTheme;
  highlighted: boolean;
}) {
  const left = guide.x * view.width;
  const top = guide.y * view.height;
  const width = guide.width * view.width;
  const height = guide.height * view.height;
  const dim = [styles.dim, { backgroundColor: theme.overlayColor }];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[dim, styles.above, { height: top }]} />
      <View style={[dim, styles.below, { top: top + height }]} />
      <View style={[dim, styles.leftOf, { width: left, top, height }]} />
      <View
        style={[dim, styles.rightOf, { left: left + width, top, height }]}
      />
      <View
        style={[
          styles.frame,
          {
            left,
            top,
            width,
            height,
            borderRadius: theme.frameRadius,
            borderColor: highlighted ? theme.activeColor : theme.frameColor,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  dim: { position: 'absolute' },
  above: { left: 0, right: 0, top: 0 },
  below: { left: 0, right: 0, bottom: 0 },
  leftOf: { left: 0 },
  rightOf: { right: 0 },
  frame: { position: 'absolute', borderWidth: 3 },
  centered: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  top: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottom: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    right: 24,
    alignItems: 'center',
    gap: 16,
  },
  row: { flexDirection: 'row', gap: 12, marginTop: 24 },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
  step: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 16, textAlign: 'center', marginTop: 8 },
  button: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  buttonText: { fontSize: 15, fontWeight: '600' },
});
