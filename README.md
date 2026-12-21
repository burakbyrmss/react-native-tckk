# react-native-tckk

Offline React Native SDK for the Turkish electronic national identity card (T.C. Kimlik Kartı, TCKK).

> **Status: early development (M2 and M3 done; M5 Selfie built, awaiting calibration; M4 Chip Read waiting on the legal review).** The API below is the only one that exists today. Nothing here is ready for production identity verification.

## Planned scope (V1)

- **Card Scan**: guided capture of the Front Side and Back Side, reading the Visual Zone and the MRZ, with per-field Consistency Flags.
- **Selfie** capture with Quality Checks. No biometric matching, no liveness.
- **Chip Read** over NFC: experimental, and gated on a protocol feasibility spike and a legal review ([ADR 0004](docs/adr/0004-chip-read-gated-on-feasibility-and-legal-review.md)).

Everything runs on-device. No backend, no network calls, and no identity data in logs.

See [GLOSSARY.md](GLOSSARY.md) for the domain language and [docs/adr](docs/adr) for architecture decisions.

## Requirements

- React Native New Architecture (the legacy architecture is not supported)
- iOS 15.1+ and Android 7.0+ (API 24)

## Installation

```sh
npm install react-native-tckk@beta
```

Only a beta is published so far, so install it with the `beta` tag.

### Expo

Add the config plugin to `app.json` and use a [development build](https://docs.expo.dev/develop/development-builds/introduction/) (the SDK has native code, so it does not run in Expo Go):

```json
{
  "expo": {
    "plugins": [
      ["react-native-tckk", { "nfcUsageDescription": "Reads the chip of your identity card." }]
    ]
  }
}
```

The plugin sets up NFC on iOS (usage text, Tag Reading entitlement, application identifiers). Android needs no configuration.

### Bare React Native (iOS)

Add `NSCameraUsageDescription`, `NFCReaderUsageDescription` and `com.apple.developer.nfc.readersession.iso7816.select-identifiers` to `Info.plist`, and the NFC Tag Reading capability to your target. [plugin/withTckk.js](plugin/withTckk.js) lists the identifiers.

## Usage

### Card Scan

A full-screen, guided scan of the Front Side and then the Back Side. Each side is captured automatically once it reads well. Text is read on the device (ML Kit on Android, Apple Vision on iOS).

```tsx
import { CardScan, clearCaptures } from 'react-native-tckk';

<CardScan
  locale="en" // or "tr" (default)
  onComplete={({ card, images }) => {
    card.idNumber; // from the MRZ, which passed every check digit
    card.givenNames; // from the Front Side, with Turkish characters
    card.consistencyFlags; // fields where the Front Side and the MRZ disagree
    images.cardPortrait.uri; // file:// URI in the SDK's capture folder
  }}
  onCancel={() => {}}
  onError={(error) => console.warn(error.code)}
/>;

await clearCaptures(); // delete every image the SDK saved, once you are done with them
```

- Checksummed fields (ID Number, Document Number, dates, sex) come from the MRZ; names come from the Front Side. A disagreement adds a Consistency Flag and never changes a value ([ADR 0005](docs/adr/0005-mrz-authoritative-front-side-for-names.md)).
- `card.diacriticsUnreliable` is true when names may be missing Turkish characters, for example when Apple Vision cannot read Turkish on the device.
- Change the text with `strings` and the look with `theme`. The screen is portrait-only.
- Have your own camera? Use `readFrontSide(uri)`, `readBackSide(uri)` or `recognizeText(uri)` on a photo, or build your own screen on `CameraView`.

### Selfie

A full-screen capture with the front camera. The photo is taken automatically once the face passes the Quality Check (one face, centered, close enough, looking straight, enough light, sharp). No face matching and no liveness.

```tsx
import { SelfieCapture } from 'react-native-tckk';

<SelfieCapture
  onComplete={({ image, quality }) => {
    image.uri; // file:// URI in the SDK's capture folder
    quality.brightness; // 0 to 1
  }}
  onCancel={() => {}}
  thresholds={{ maxHeadAngle: 10 }} // optional, see DEFAULT_SELFIE_THRESHOLDS
/>;
```

The rules run in TypeScript, so they are the same on Android and iOS. To check a photo taken by your own camera, use `checkSelfieImage(uri)`.

### Parse and validate an MRZ

```ts
import { parseMrz } from 'react-native-tckk';

const mrz = parseMrz([line1, line2, line3]); // three OCR'd lines from the Back Side
if (mrz.valid) {
  // every check digit, the ID Number checksum and the issuing state passed
  console.log(mrz.documentNumber, mrz.birthDate, mrz.expiryDate);
} else {
  console.log(mrz.checks); // which check failed
}
```

`parseMrz` normalizes OCR noise and corrects look-alike characters (such as `O` and `0`) only in positions that must hold digits or letters. Check digits then decide whether the result is trusted. It throws a `TckkError` with code `MRZ_FORMAT_INVALID` when the lines are not a 3 x 30 TD1 MRZ.

### Validate an ID Number

```ts
import { validateIdNumber } from 'react-native-tckk';

validateIdNumber('10000000146'); // true: a synthetic number with a valid checksum
```

### Device capabilities

```ts
import { getDeviceCapabilities, isTckkError } from 'react-native-tckk';

try {
  const { nfcSupported, nfcEnabled, cameraAvailable } =
    await getDeviceCapabilities();
} catch (e) {
  if (isTckkError(e)) {
    console.warn(e.code);
  }
}
```

### Experimental: chip probe

`experimental_runChipProbe()` is a research tool for the [chip feasibility spike](docs/spikes/0001-chip-probe.md). It reports which applications and security protocols a card's chip exposes, and reads no personal data. It is not a Chip Read API and will be removed or replaced.

## Privacy

The SDK has no backend, makes no network calls of its own and logs nothing. Photos are written only to its capture folder: call `clearCaptures()` when you are done with them. On Android, Google ML Kit sends diagnostics (not images or text) to Google. Read [docs/privacy.md](docs/privacy.md) before shipping: it covers what the SDK handles, where it is stored and what your app has to disclose.

## API reference

Every export is documented in [docs/api](docs/api/README.md), generated from the source with `yarn docs`.

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT
