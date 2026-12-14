export { TckkError, isTckkError, type TckkErrorCode } from './core/errors';
export { validateIdNumber } from './core/idNumber';
export {
  parseMrz,
  type IdentityCardMrz,
  type ParseMrzOptions,
} from './core/mrz/parseMrz';
export type { Sex } from './core/mrz/td1';
export { getDeviceCapabilities } from './capabilities/getDeviceCapabilities';
export type { DeviceCapabilities } from './capabilities/types';
export { experimental_runChipProbe } from './chip/probe/experimentalRunChipProbe';
export type { ChipProbeOptions } from './chip/probe/experimentalRunChipProbe';
export type {
  ChipProbeReport,
  ChipProbeStep,
  ChipProbeFindings,
  ChipSecurityInfo,
  ChipSessionInfo,
} from './chip/probe/types';

// Card Scan
export {
  CardScan,
  type CardScanProps,
  type CardScanResult,
  type CardScanImages,
} from './scan/CardScan';
export {
  CARD_SCAN_STRINGS,
  type CardScanStrings,
  type CardScanLocale,
} from './scan/strings';
export { DEFAULT_CARD_SCAN_THEME, type CardScanTheme } from './scan/theme';
export {
  CameraView,
  type CameraViewProps,
  type CameraViewHandle,
} from './camera/CameraView';
export type {
  IdentityCard,
  ConsistencyFlag,
  ConsistencyField,
} from './core/card/identityCard';
export {
  parseFrontSide,
  type FrontSide,
  type ParseFrontSideOptions,
} from './core/card/frontSide';
export { findValidMrz } from './core/card/findMrz';
export type { TextLine } from './core/card/text';
export type { Rect, Size } from './core/card/geometry';

// Images
export {
  recognizeText,
  cropImage,
  clearCaptures,
  getCameraPermission,
  requestCameraPermission,
} from './images/nativeImages';
export { readFrontSide, readBackSide } from './images/readCardImage';
export type {
  CapturedImage,
  RecognizedText,
  CameraPermission,
} from './images/types';

// Selfie
export {
  SelfieCapture,
  type SelfieCaptureProps,
  type SelfieResult,
} from './selfie/SelfieCapture';
export {
  SELFIE_STRINGS,
  type SelfieStrings,
  type SelfieLocale,
} from './selfie/strings';
export { checkSelfieImage } from './selfie/checkSelfieImage';
export {
  checkSelfieQuality,
  DEFAULT_SELFIE_THRESHOLDS,
  type SelfieQuality,
  type SelfieQualityThresholds,
  type QualityIssue,
  type DetectedFace,
  type DetectedFaces,
} from './core/selfie/qualityCheck';
export { detectFaces } from './images/nativeImages';
export type { FaceDetection } from './images/types';
export { DEFAULT_CAPTURE_THEME, type CaptureTheme } from './ui/theme';
