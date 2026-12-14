# react-native-tckk

Offline React Native SDK for the Turkish electronic national identity card (T.C. Kimlik Kartı, TCKK).

> **Status: early development (M0 — scaffold).** The API below is the only one that exists today. Nothing here is ready for production identity verification.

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

## Usage

```ts
import { getDeviceCapabilities, isTckkError } from 'react-native-tckk';

try {
  const { nfcSupported, nfcEnabled, cameraAvailable } =
    await getDeviceCapabilities();
} catch (e) {
  if (isTckkError(e)) {
    console.warn(e.code); // 'UNSUPPORTED_PLATFORM' | 'NATIVE_FAILURE'
  }
}
```

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT
