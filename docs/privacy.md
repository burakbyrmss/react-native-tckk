# Privacy notes

`react-native-tckk` reads Turkish Identity Cards and takes selfies. Everything it handles is personal data, and the photos and names are sensitive. This page says what the SDK does with that data, so you can describe it accurately in your own privacy notice and your app store declarations.

This page describes the SDK's behavior. It is not legal advice, and it does not make your app compliant with KVKK (Law No. 6698), GDPR or any other law. Your app is the data controller: you decide what to collect, why, for how long and with whom you share it.

## What the SDK does not do

- **No backend, no network calls of its own.** The SDK sends nothing to the SDK's authors or to any server it chose. Text recognition and face detection run on the device.
- **No logging.** SDK code does not write identity data to the console, to native logs or to analytics. A lint rule forbids `console` in SDK code.
- **No biometrics.** It does not compare faces, compute face templates or check liveness. The Selfie Quality Check judges whether a photo is usable, not who is in it.
- **No storage beyond the capture folder** described below.

## Data the SDK handles

| Feature | What it reads | What it returns to your app | Where it is stored |
| --- | --- | --- | --- |
| `CardScan` | Camera frames of both sides of the card | `IdentityCard` (names, ID Number, Document Number, dates, sex, nationality) and photos of both sides plus the Card Portrait | Photos in the capture folder; the rest only in memory |
| `readFrontSide`, `readBackSide`, `recognizeText` | An image file you pass | Recognized text and parsed fields | In memory |
| `SelfieCapture`, `checkSelfieImage`, `detectFaces` | Front camera frames or an image file you pass | The Selfie photo, face boxes, head angles, brightness and sharpness | The Selfie in the capture folder; the rest only in memory |
| `parseMrz`, `validateIdNumber` | Strings you pass | Parsed and validated fields | In memory |
| `experimental_runChipProbe` | The card's chip over NFC | A report of the commands sent, status words and response lengths. It never contains the response data | In memory |

Live camera frames are analyzed and dropped; the SDK keeps none of them.

### The capture folder

Every photo the SDK returns is a JPEG in one folder, `tckk-captures`, in the app's cache directory (Android `Context.cacheDir`, iOS `NSTemporaryDirectory()`).

- The operating system may delete it when storage runs low, but it may also keep it for a long time. **Do not rely on that.**
- Call `clearCaptures()` as soon as you have uploaded, copied or discarded the photos. It deletes the whole folder.
- The folder is inside the app sandbox, so other apps cannot read it. Android Auto Backup and iOS backups skip cache and temporary directories.

## Third-party components

On **iOS**, text recognition and face detection use Apple's Vision framework, which runs on the device.

On **Android**, they use Google ML Kit with the bundled models, which also run on the device. Images and recognized text are not sent anywhere. However, the ML Kit libraries send **diagnostics and usage analytics** to Google: device information (manufacturer, model, OS version), event types and error codes. Your app's Google Play Data safety form has to cover this. See Google's [ML Kit Android data disclosure](https://developers.google.com/ml-kit/android-data-disclosure).

## Permissions

| Permission | Why | When |
| --- | --- | --- |
| Camera | `CardScan` and `SelfieCapture` | The SDK asks when one of these screens opens. If the user refuses, the screen explains and offers Settings |
| NFC | Chip reading | Android declares it; it is granted at install. iOS needs the NFC entitlement and `NFCReaderUsageDescription` |

The Expo config plugin sets the iOS usage descriptions. Replace the default texts with ones that say what *your* app does with the data.

## Checklist for your app

- Ask for consent, or rely on another legal basis, **before** opening `CardScan` or `SelfieCapture`, and say why you need the data.
- Keep only the fields you need. `IdentityCard` contains more than most flows need.
- Call `clearCaptures()` when the photos are no longer needed, including when the user cancels.
- Do not log `IdentityCard`, recognized text or photo URIs, including in crash reports.
- Encrypt in transit and at rest whatever you send to your backend.
- Mention ML Kit's diagnostics in your Android privacy disclosures.

## How the repository protects test data

The repository holds no real identity data. A test (`src/__tests__/dataPolicy.test.ts`) scans every file for checksum-valid ID Numbers, Document Numbers and Turkish MRZ lines that are not in the synthetic allowlist, and rejects any image other than app icons. Diagnostics shared during development contain counts and timings, never values read from a card.
