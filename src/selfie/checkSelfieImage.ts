import {
  checkSelfieQuality,
  type DetectedFaces,
  type SelfieQuality,
  type SelfieQualityThresholds,
} from '../core/selfie/qualityCheck';
import { relativeTo, type Rect } from '../core/card/geometry';
import { detectFaces } from '../images/nativeImages';
import type { FaceDetection } from '../images/types';

/** Re-expresses detected faces relative to the region a person actually sees. */
export function facesInRegion(
  detection: FaceDetection,
  region: Rect
): DetectedFaces {
  return {
    faces: detection.faces.map((face) => ({
      ...face,
      box: relativeTo(face.box, region),
    })),
    primaryLuma: detection.primaryLuma,
  };
}

/**
 * The Quality Check of a Selfie photo taken by the app's own camera. The whole image is
 * the frame: the face must be centered in it.
 */
export async function checkSelfieImage(
  uri: string,
  thresholds: Partial<SelfieQualityThresholds> = {}
): Promise<SelfieQuality> {
  const detection = await detectFaces(uri);
  return checkSelfieQuality(
    facesInRegion(detection, { x: 0, y: 0, width: 1, height: 1 }),
    thresholds
  );
}
