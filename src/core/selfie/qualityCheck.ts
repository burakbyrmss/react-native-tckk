import type { Rect } from '../card/geometry';
import { lumaStats } from './luma';

/** A face found by the platform face detector. */
export type DetectedFace = {
  /** Normalized to the region being judged (the visible preview), origin top-left. */
  box: Rect;
  /** Head angles in degrees, or null when the detector does not report them. */
  yaw: number | null;
  pitch: number | null;
  roll: number | null;
  /** iOS only: Apple Vision's capture quality, 0 to 1, for comparing captures. */
  captureQuality: number | null;
};

/** The input of `checkSelfieQuality`: the faces in the judged region. */
export type DetectedFaces = {
  faces: DetectedFace[];
  /** 64 x 64 luma grid of the largest face, or null when there is no face. */
  primaryLuma: readonly number[] | null;
};

/** Why a Selfie fails its Quality Check, in the order a person should fix them. */
export type QualityIssue =
  | 'noFace'
  | 'multipleFaces'
  | 'faceTooSmall'
  | 'faceTooLarge'
  | 'faceNotCentered'
  | 'headTurned'
  | 'tooDark'
  | 'tooBright'
  | 'blurry'
  | 'lowCaptureQuality';

/** Limits of the Selfie Quality Check. See `DEFAULT_SELFIE_THRESHOLDS`. */
export type SelfieQualityThresholds = {
  /** Largest allowed yaw, pitch or roll, in degrees. */
  maxHeadAngle: number;
  /** Face width as a fraction of the frame width. */
  minFaceWidth: number;
  maxFaceWidth: number;
  /** Largest distance of the face center from the frame center, as a fraction of the frame. */
  maxCenterOffset: number;
  minBrightness: number;
  maxBrightness: number;
  minSharpness: number;
  /** iOS only, off by default: Apple meant the score for comparing captures, not as a cut-off. */
  minCaptureQuality: number | null;
};

/** Defaults from the plan. Brightness and sharpness still need calibration (docs/spikes/0003). */
export const DEFAULT_SELFIE_THRESHOLDS: SelfieQualityThresholds = {
  maxHeadAngle: 15,
  minFaceWidth: 0.3,
  maxFaceWidth: 0.8,
  maxCenterOffset: 0.15,
  minBrightness: 0.25,
  maxBrightness: 0.85,
  minSharpness: 30,
  minCaptureQuality: null,
};

/** The result of the Selfie Quality Check. */
export type SelfieQuality = {
  passed: boolean;
  /** Every failed criterion, most important first. Empty when passed. */
  issues: QualityIssue[];
  /** The face that was judged, or null when there was not exactly one. */
  face: DetectedFace | null;
  /** Mean luma of the face, 0 to 1. Null without a face. */
  brightness: number | null;
  /** Laplacian variance of the face grid. Null without a face. */
  sharpness: number | null;
};

/** The Quality Check of a Selfie: the same rules and thresholds on every platform. */
export function checkSelfieQuality(
  detected: DetectedFaces,
  thresholds: Partial<SelfieQualityThresholds> = {}
): SelfieQuality {
  const t = { ...DEFAULT_SELFIE_THRESHOLDS, ...thresholds };
  const fail = (issue: QualityIssue): SelfieQuality => ({
    passed: false,
    issues: [issue],
    face: null,
    brightness: null,
    sharpness: null,
  });
  if (detected.faces.length === 0) {
    return fail('noFace');
  }
  if (detected.faces.length > 1) {
    return fail('multipleFaces');
  }
  const face = detected.faces[0]!;
  const stats = detected.primaryLuma ? lumaStats(detected.primaryLuma) : null;

  const issues: QualityIssue[] = [];
  const { box } = face;
  if (box.width < t.minFaceWidth) {
    issues.push('faceTooSmall');
  }
  if (box.width > t.maxFaceWidth) {
    issues.push('faceTooLarge');
  }
  const dx = box.x + box.width / 2 - 0.5;
  const dy = box.y + box.height / 2 - 0.5;
  if (Math.hypot(dx, dy) > t.maxCenterOffset) {
    issues.push('faceNotCentered');
  }
  const angles = [face.yaw, face.pitch, face.roll];
  if (
    angles.some((angle) => angle !== null && Math.abs(angle) > t.maxHeadAngle)
  ) {
    issues.push('headTurned');
  }
  if (stats && stats.brightness < t.minBrightness) {
    issues.push('tooDark');
  }
  if (stats && stats.brightness > t.maxBrightness) {
    issues.push('tooBright');
  }
  if (stats && stats.sharpness < t.minSharpness) {
    issues.push('blurry');
  }
  if (
    t.minCaptureQuality !== null &&
    face.captureQuality !== null &&
    face.captureQuality < t.minCaptureQuality
  ) {
    issues.push('lowCaptureQuality');
  }
  return {
    passed: issues.length === 0,
    issues,
    face,
    brightness: stats?.brightness ?? null,
    sharpness: stats?.sharpness ?? null,
  };
}
