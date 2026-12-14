# Spike 0003: Selfie Quality Check calibration

The Selfie Quality Check (M5) uses the defaults agreed in the plan: one face, head angles within ±15°, face at least 30% of the frame width, face centered. Brightness and sharpness have no agreed numbers yet: the defaults below are first guesses to calibrate on real phones.

The rules run in TypeScript (`src/core/selfie`), so the thresholds are the same on both platforms. Native code only reports the face box, head angles and a 64 x 64 luma grid of the face.

## How to run

1. Install a development build of the example app that includes M5.
2. Tap **Take selfie** and follow the hints. Then tap **Share diagnostics**: it shares the numbers below, never the photo.
3. Repeat in these conditions, on each phone: normal indoor light; dim room; facing a window (backlit); phone moving slightly; head turned about 20°.

## Thresholds to calibrate

| Threshold | Default | Question | iOS | Android |
| --- | --- | --- | --- | --- |
| `minBrightness` / `maxBrightness` | 0.25 / 0.85 | Does a dim room fail and normal light pass? | — | — |
| `minSharpness` | 30 | Does a moving phone fail and a still one pass? Note the `sharpness` values. | — | — |
| `maxHeadAngle` | 15° | Does a 20° turn fail? Do yaw, pitch and roll have the same sign convention on both platforms? | — | — |
| `minFaceWidth` / `maxFaceWidth` | 0.3 / 0.8 | Is the oval guide the right size for these limits? | — | — |
| `minCaptureQuality` | off | iOS only. Are scores stable enough to use as a cut-off? | — | n/a |

## Verdict

TBD.
