# Chip protocol lives in TypeScript; native code is only an APDU transport

The Chip's access control, secure messaging and file parsing are implemented once in pure TypeScript (with audited `@noble/*` crypto) on top of a native `transceive(apdu)` transport, instead of using JMRTD (Android) and NFCPassportReader (iOS) or writing the protocol twice in Kotlin and Swift. We do this because the Identity Card's chip protocol is unverified and must not be assumed to be passport BAC/PACE, because the existing libraries bake in passport assumptions (and JMRTD is LGPL), and because one implementation can be tested in CI against a simulated Chip with synthetic data.

## Consequences

- Each APDU crosses the JS/native boundary. If NFC session timeouts become a problem (iOS especially), batch APDUs in the native layer before moving protocol logic back to native code.
- Native code never sees the access key or decrypted payloads, which keeps PII out of native logs.
