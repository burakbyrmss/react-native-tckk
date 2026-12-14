# react-native-tckk

An offline SDK for capturing and reading the Turkish electronic national identity card (T.C. Kimlik Kartı) in React Native apps.

## The card

**Identity Card**:
The post-2017 Turkish national identity card with an embedded chip (TCKK). The only document this SDK supports.
_Avoid_: ID, kimlik, document, nüfus cüzdanı (that is the old paper card, out of scope), Yabancı Kimlik (foreigner card, out of scope)

**Front Side**:
The face of the Identity Card that carries the Card Portrait and most of the Visual Zone.
_Avoid_: recto, face side

**Back Side**:
The face of the Identity Card that carries the MRZ.
_Avoid_: verso, rear

**Visual Zone**:
The printed, human-readable fields on the Identity Card, including names in Turkish characters.
_Avoid_: VIZ, front text, OCR fields

**MRZ**:
The three-line, 30-character machine-readable zone on the Back Side, protected by check digits.
_Avoid_: barcode, OCR line

**ID Number**:
The 11-digit T.C. Kimlik Numarası identifying the person, with its own checksum.
_Avoid_: TCKN, national number, personal number, identity number

**Document Number**:
The serial number identifying this particular Identity Card (Seri No), which changes when the card is reissued.
_Avoid_: serial, card number, seri no

## Capturing

**Card Scan**:
A guided capture of the Front Side followed by the Back Side, producing one combined reading of the Identity Card.
_Avoid_: OCR, scan, KYC flow

**Consistency Flag**:
A per-field marker that a value read from the Visual Zone disagrees with the same value read from the MRZ.
_Avoid_: mismatch error, validation failure

**Quality Check**:
A pass/fail judgement on whether a capture is usable (framing, sharpness, lighting, pose).
_Avoid_: liveness, verification

## Chip

**Chip**:
The contactless integrated circuit embedded in the Identity Card.
_Avoid_: NFC, eID, smart card

**Chip Read**:
Retrieving data from the Chip over NFC.
_Avoid_: NFC scan, NFC reading

## Faces

**Selfie**:
A live photo of the person taken with the device's front camera.
_Avoid_: face, face capture, liveness

**Card Portrait**:
The photo printed on the Front Side.
_Avoid_: face, card photo

**Chip Portrait**:
The facial image stored on the Chip.
_Avoid_: face, DG2 image, chip photo
