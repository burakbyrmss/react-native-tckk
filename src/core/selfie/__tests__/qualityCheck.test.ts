import { LUMA_GRID_SIZE } from '../luma';
import {
  checkSelfieQuality,
  type DetectedFace,
  type DetectedFaces,
} from '../qualityCheck';

const N = LUMA_GRID_SIZE;
/** A mid-grey grid with sharp stripes: bright enough and sharp. */
const goodLuma = Array.from({ length: N * N }, (_, i) =>
  (i % N) % 8 < 4 ? 90 : 170
);
const flat = (value: number) => Array<number>(N * N).fill(value);

const face = (overrides: Partial<DetectedFace> = {}): DetectedFace => ({
  box: { x: 0.3, y: 0.3, width: 0.4, height: 0.45 },
  yaw: 2,
  pitch: -3,
  roll: 1,
  captureQuality: null,
  ...overrides,
});

const one = (
  overrides: Partial<DetectedFace> = {},
  luma: number[] | null = goodLuma
): DetectedFaces => ({ faces: [face(overrides)], primaryLuma: luma });

describe('checkSelfieQuality', () => {
  it('passes one centered, frontal, well-lit, sharp face', () => {
    const quality = checkSelfieQuality(one());
    expect(quality.passed).toBe(true);
    expect(quality.issues).toEqual([]);
    expect(quality.face).not.toBeNull();
    expect(quality.brightness).toBeCloseTo(130 / 255);
    expect(quality.sharpness).toBeGreaterThan(30);
  });

  it('needs exactly one face', () => {
    expect(checkSelfieQuality({ faces: [], primaryLuma: null })).toMatchObject({
      passed: false,
      issues: ['noFace'],
      face: null,
    });
    expect(
      checkSelfieQuality({ faces: [face(), face()], primaryLuma: goodLuma })
        .issues
    ).toEqual(['multipleFaces']);
  });

  it('checks size and position', () => {
    expect(
      checkSelfieQuality(
        one({ box: { x: 0.4, y: 0.4, width: 0.2, height: 0.2 } })
      ).issues
    ).toEqual(['faceTooSmall']);
    expect(
      checkSelfieQuality(
        one({ box: { x: 0.05, y: 0.1, width: 0.9, height: 0.8 } })
      ).issues
    ).toEqual(['faceTooLarge']);
    expect(
      checkSelfieQuality(
        one({ box: { x: 0.55, y: 0.3, width: 0.4, height: 0.4 } })
      ).issues
    ).toEqual(['faceNotCentered']);
  });

  it.each(['yaw', 'pitch', 'roll'] as const)('rejects a large %s', (angle) => {
    expect(checkSelfieQuality(one({ [angle]: -20 })).issues).toEqual([
      'headTurned',
    ]);
  });

  it('skips angles the detector does not report', () => {
    expect(
      checkSelfieQuality(one({ yaw: null, pitch: null, roll: null })).passed
    ).toBe(true);
  });

  it('checks light and sharpness from the luma grid', () => {
    expect(checkSelfieQuality(one({}, flat(20))).issues).toEqual([
      'tooDark',
      'blurry',
    ]);
    expect(checkSelfieQuality(one({}, flat(240))).issues).toEqual([
      'tooBright',
      'blurry',
    ]);
  });

  it('skips light and sharpness without a usable grid', () => {
    for (const luma of [null, [1, 2, 3]]) {
      const quality = checkSelfieQuality(one({}, luma));
      expect(quality.passed).toBe(true);
      expect(quality.brightness).toBeNull();
      expect(quality.sharpness).toBeNull();
    }
  });

  it('uses the capture quality only when a threshold is set and a score exists', () => {
    expect(checkSelfieQuality(one({ captureQuality: 0.1 })).passed).toBe(true);
    expect(
      checkSelfieQuality(one({ captureQuality: 0.1 }), {
        minCaptureQuality: 0.3,
      }).issues
    ).toEqual(['lowCaptureQuality']);
    expect(
      checkSelfieQuality(one({ captureQuality: null }), {
        minCaptureQuality: 0.3,
      }).passed
    ).toBe(true);
  });

  it('lists every issue, most important first', () => {
    const quality = checkSelfieQuality(
      one({ box: { x: 0, y: 0, width: 0.1, height: 0.1 }, yaw: 40 }, flat(10))
    );
    expect(quality.issues).toEqual([
      'faceTooSmall',
      'faceNotCentered',
      'headTurned',
      'tooDark',
      'blurry',
    ]);
  });
});
