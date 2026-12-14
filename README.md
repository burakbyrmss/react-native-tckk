# react-native-tckk

Offline React Native SDK for the Turkish electronic national identity card (T.C. Kimlik Kartı, TCKK).

> **Status: early development (M2 done, M1 spike ready to run).** The API below is the only one that exists today. Nothing here is ready for production identity verification.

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
npm install react-native-tckk
```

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

Add `NFCReaderUsageDescription` and `com.apple.developer.nfc.readersession.iso7816.select-identifiers` to `Info.plist`, and the NFC Tag Reading capability to your target. [plugin/withTckk.js](plugin/withTckk.js) lists the identifiers.

## Usage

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

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT
