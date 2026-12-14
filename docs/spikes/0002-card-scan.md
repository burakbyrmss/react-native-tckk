# Spike 0002: Card Scan calibration on real cards

The Card Scan (M3) was built and tested against synthetic text layouts only. A few of its
assumptions can only be checked with a real Identity Card. This page lists them so they
are checked once, on the device matrix, without sharing any personal data.

## Rules

- Never share photos, screenshots or values from a real card. Report only yes/no answers,
  timings, and the "Share diagnostics" output of the example app (field read: true/false).
- Delete results with "Clear result and images" when done.

## How to run

1. Install a development build of the example app (see CONTRIBUTING.md).
2. Tap **Scan identity card**, scan the front, then the back.
3. Check the results on screen against the card, then tap **Share diagnostics**.
4. Repeat 5 times per phone, in normal indoor light; once more with the torch on.

## Assumptions to check

| # | Assumption | Where it lives | Result |
| --- | --- | --- | --- |
| C-1 | Each value is printed below its label, left-aligned with it. | `src/core/card/frontSide.ts` | iOS: yes (all fields read) |
| C-2 | Labels read as `Soyadı / Surname`, `Adı / Given Name(s)`, `Doğum Tarihi / Date of Birth`, `Cinsiyeti / Gender`, `Seri No / Document No`, `Uyruğu / Nationality`, `Son Geçerlilik / Valid Until`, `T.C. Kimlik No / TR Identity No`. | `LABELS` in `frontSide.ts` | iOS: yes |
| C-3 | Sex is printed as `K/F` or `E/M`; dates as `DD.MM.YYYY`. | `frontSide.ts` | iOS: yes |
| C-4 | The Document Number has the shape letter, 2 digits, letter, 5 digits. | `DOCUMENT_NUMBER_SHAPE` | iOS: read, matches MRZ |
| C-5 | The Card Portrait lies inside `CARD_PORTRAIT_REGION` (left third of the card). Check that the cropped portrait shows the whole face and little else. | `src/core/card/geometry.ts` | iOS: yes, crops look good |
| C-6 | MRZ names write Ü as U (not UE), so names compare equal after folding. Check that a correct scan has no `surname` / `givenNames` Consistency Flags. | `src/core/card/identityCard.ts` | iOS: yes, no flags |
| C-7 | iOS: Apple Vision reads Turkish on the test phone (`diacriticsUnreliable` is false). | `ios/TckkTextRecognizer.swift` | **Yes**: `diacriticsUnreliable` false on iPhone 13 |
| C-8 | Android: ML Kit reads Ç, Ğ, İ, Ö, Ş, Ü in names correctly. | `android/.../TckkTextRecognition.kt` | **Yes**: all fields read, no name Consistency Flags |

## Targets (from the plan)

| Target | Result |
| --- | --- |
| Whole Card Scan (both sides) in under 10 s; MRZ read within 3 s of showing the back | iOS 15.0 s, Android 16.9 s for the whole scan, including turning the card over; per-side timing not measured yet |
| At least 95% of front-side fields read correctly over all runs | iOS 8/8, Android 8/8 on the first runs |
| No accepted MRZ that fails a check digit (guaranteed by `findValidMrz`; confirm no wrong values) | — |
| Works in airplane mode | — |

## Verdict

TBD.
