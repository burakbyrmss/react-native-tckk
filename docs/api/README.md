**react-native-tckk**

***

# react-native-tckk

## Classes

### TckkError

Every error the SDK throws or reports. Switch on `code`; `message` is for developers and
never contains identity data.

#### Extends

- `Error`

#### Constructors

##### Constructor

> **new TckkError**(`code`, `message`, `options?`): [`TckkError`](#tckkerror)

###### Parameters

###### code

[`TckkErrorCode`](#tckkerrorcode-1)

###### message

`string`

###### options?

`ErrorOptions`

###### Returns

[`TckkError`](#tckkerror)

###### Overrides

`Error.constructor`

#### Properties

##### code

> `readonly` **code**: [`TckkErrorCode`](#tckkerrorcode-1)

## Type Aliases

### CameraPermission

> **CameraPermission** = `"granted"` \| `"denied"` \| `"undetermined"`

The camera permission. `undetermined` means the user has not been asked yet.

***

### CameraViewHandle

> **CameraViewHandle** = `object`

Methods of a `CameraView` ref.

#### Methods

##### capture()

> **capture**(): `Promise`\<[`CapturedImage`](#capturedimage)\>

Takes an upright still photo with the same field of view as the preview.

###### Returns

`Promise`\<[`CapturedImage`](#capturedimage)\>

***

### CameraViewProps

> **CameraViewProps** = `ViewProps` & `object`

Props of `CameraView`.

#### Type Declaration

##### active?

> `optional` **active?**: `boolean`

Runs the camera while true. Defaults to true.

##### facing?

> `optional` **facing?**: `"back"` \| `"front"`

##### onError?

> `optional` **onError?**: (`error`) => `void`

The camera could not start or stopped working.

###### Parameters

###### error

[`TckkError`](#tckkerror)

###### Returns

`void`

##### onFrameFaces?

> `optional` **onFrameFaces?**: (`faces`) => `void`

Called with the faces in live frames, a few times a second. Ignored when `onFrameText`
is set; leaving both out turns live analysis off.

###### Parameters

###### faces

[`FaceDetection`](#facedetection)

###### Returns

`void`

##### onFrameText?

> `optional` **onFrameText?**: (`text`) => `void`

Called with the text of live frames, a few times a second. Leaving it out turns live
text recognition off.

###### Parameters

###### text

[`RecognizedText`](#recognizedtext)

###### Returns

`void`

##### torch?

> `optional` **torch?**: `boolean`

***

### CapturedImage

> **CapturedImage** = `object`

An upright JPEG in the SDK's capture folder. Delete them all with `clearCaptures()`.

#### Properties

##### height

> **height**: `number`

##### uri

> **uri**: `string`

`file://` URI.

##### width

> **width**: `number`

***

### CaptureTheme

> **CaptureTheme** = `object`

Colors and shapes of the SDK's capture screens. Override any of them with the `theme` prop.

#### Properties

##### activeColor

> **activeColor**: `string`

Guide frame border while capturing.

##### buttonColor

> **buttonColor**: `string`

##### buttonTextColor

> **buttonTextColor**: `string`

##### fontFamily?

> `optional` **fontFamily?**: `string`

##### frameColor

> **frameColor**: `string`

Guide frame border while looking.

##### frameRadius

> **frameRadius**: `number`

##### overlayColor

> **overlayColor**: `string`

Dims the camera outside the guide frame.

##### textColor

> **textColor**: `string`

***

### CardScanImages

> **CardScanImages** = `object`

The photos `CardScan` keeps. All are upright JPEGs.

#### Properties

##### backSide

> **backSide**: [`CapturedImage`](#capturedimage)

The Back Side, cropped to the guide frame.

##### cardPortrait

> **cardPortrait**: [`CapturedImage`](#capturedimage)

The Card Portrait, cropped from the Front Side.

##### frontSide

> **frontSide**: [`CapturedImage`](#capturedimage)

The Front Side, cropped to the guide frame.

***

### CardScanLocale

> **CardScanLocale** = `"tr"` \| `"en"`

Languages `CardScan` ships texts for.

***

### CardScanProps

> **CardScanProps** = `object`

Props of `CardScan`.

#### Properties

##### locale?

> `optional` **locale?**: [`CardScanLocale`](#cardscanlocale)

Defaults to `tr`.

##### onCancel

> **onCancel**: () => `void`

The user tapped Cancel.

###### Returns

`void`

##### onComplete

> **onComplete**: (`result`) => `void`

Both sides were read and combined.

###### Parameters

###### result

[`CardScanResult`](#cardscanresult)

###### Returns

`void`

##### onError?

> `optional` **onError?**: (`error`) => `void`

The camera cannot be used. Permission refusals are shown on screen instead.

###### Parameters

###### error

[`TckkError`](#tckkerror)

###### Returns

`void`

##### strings?

> `optional` **strings?**: `Partial`\<[`CardScanStrings`](#cardscanstrings)\>

##### style?

> `optional` **style?**: `StyleProp`\<`ViewStyle`\>

##### theme?

> `optional` **theme?**: `Partial`\<[`CardScanTheme`](#cardscantheme)\>

***

### CardScanResult

> **CardScanResult** = `object`

What `CardScan` returns when both sides were read.

#### Properties

##### card

> **card**: [`IdentityCard`](#identitycard)

##### images

> **images**: [`CardScanImages`](#cardscanimages)

Files in the SDK's capture folder: delete them with `clearCaptures()` when done.

***

### CardScanStrings

> **CardScanStrings** = `object`

Every text the Card Scan screen shows. Override any of them with the `strings` prop.

#### Properties

##### backHint

> **backHint**: `string`

##### backStep

> **backStep**: `string`

##### cancel

> **cancel**: `string`

##### frontHint

> **frontHint**: `string`

##### frontStep

> **frontStep**: `string`

##### holdStill

> **holdStill**: `string`

##### openSettings

> **openSettings**: `string`

##### permissionBody

> **permissionBody**: `string`

##### permissionTitle

> **permissionTitle**: `string`

##### torch

> **torch**: `string`

***

### CardScanTheme

> **CardScanTheme** = [`CaptureTheme`](#capturetheme)

Colors and shapes of the Card Scan screen; the same as every capture screen.

***

### ChipProbeFindings

> **ChipProbeFindings** = `object`

What the chip probe learned about the Chip's file structure and security protocols.

#### Properties

##### applications

> **applications**: `object`[]

###### aid

> **aid**: `string`

###### name

> **name**: `string`

###### selectable

> **selectable**: `boolean`

###### sw

> **sw**: `string`

##### cardAccess

> **cardAccess**: [`ChipSecurityInfo`](#chipsecurityinfo)[] \| `null`

SecurityInfos in EF.CardAccess, or null if it could not be read.

##### efAtrInfoLength

> **efAtrInfoLength**: `number` \| `null`

##### efDirApplications

> **efDirApplications**: `object`[] \| `null`

Applications listed in EF.DIR, or null if EF.DIR could not be read.

##### icao

> **icao**: \{ `challengeLength`: `number`; `efComReadSw`: `string` \| `null`; `efComSelectSw`: `string`; `getChallengeSw`: `string`; \} \| `null`

Present only when the ICAO LDS1 application was selectable.

###### Union Members

###### Type Literal

\{ `challengeLength`: `number`; `efComReadSw`: `string` \| `null`; `efComSelectSw`: `string`; `getChallengeSw`: `string`; \}

###### challengeLength

> **challengeLength**: `number`

###### efComReadSw

> **efComReadSw**: `string` \| `null`

Status of reading EF.COM before any authentication; 9000 would mean no access control.

###### efComSelectSw

> **efComSelectSw**: `string`

###### getChallengeSw

> **getChallengeSw**: `string`

***

`null`

##### masterFileSelectable

> **masterFileSelectable**: `boolean`

***

### ChipProbeOptions

> **ChipProbeOptions** = `object`

Options for `experimental_runChipProbe`.

#### Properties

##### alertMessage?

> `optional` **alertMessage?**: `string`

iOS NFC sheet text.

***

### ChipProbeReport

> **ChipProbeReport** = `object`

Everything the chip probe reports. By design it holds only status words, lengths,
application identifiers and protocol identifiers: never data read from personal files
(docs/adr/0004). Safe to share for analysis.

#### Properties

##### aborted

> **aborted**: [`TckkErrorCode`](#tckkerrorcode-1) \| `null`

Set when the probe stopped early, e.g. because the card was moved away.

##### findings

> **findings**: [`ChipProbeFindings`](#chipprobefindings)

##### platform

> **platform**: `string`

##### probeVersion

> **probeVersion**: `1`

##### session

> **session**: [`ChipSessionInfo`](#chipsessioninfo)

##### steps

> **steps**: [`ChipProbeStep`](#chipprobestep)[]

***

### ChipProbeStep

> **ChipProbeStep** = `object`

One command the chip probe sent, and how the chip answered.

#### Properties

##### command

> **command**: `string`

The command sent, in hex. Commands carry no personal data.

##### meaning

> **meaning**: `string`

##### name

> **name**: `string`

##### responseLength

> **responseLength**: `number`

Length of the response data. The data itself is never recorded.

##### sw

> **sw**: `string`

***

### ChipSecurityInfo

> **ChipSecurityInfo** = `object`

A SecurityInfo entry from EF.CardAccess: a protocol the Chip supports.

#### Properties

##### name

> **name**: `string` \| `null`

##### oid

> **oid**: `string`

##### parameterId

> **parameterId**: `number` \| `null`

##### parameterName

> **parameterName**: `string` \| `null`

##### version

> **version**: `number` \| `null`

***

### ChipSessionInfo

> **ChipSessionInfo** = `object`

How the operating system connected to the Chip.

#### Properties

##### extendedLengthSupported

> **extendedLengthSupported**: `boolean` \| `null`

##### historicalBytes

> **historicalBytes**: `string` \| `null`

Historical bytes (ISO 14443-4 ATS) or higher-layer response: identify the chip product.

##### initialSelectedAid

> **initialSelectedAid**: `string` \| `null`

iOS only: the AID from select-identifiers the card answered.

##### interface

> **interface**: `string`

How the OS exposed the card, e.g. `IsoDep`, `iso7816` or `miFare`.

##### maxTransceiveLength

> **maxTransceiveLength**: `number` \| `null`

***

### ConsistencyField

> **ConsistencyField** = `"idNumber"` \| `"documentNumber"` \| `"birthDate"` \| `"expiryDate"` \| `"sex"` \| `"surname"` \| `"givenNames"`

A field read from both the Visual Zone and the MRZ.

***

### ConsistencyFlag

> **ConsistencyFlag** = `object`

A value read from the Visual Zone disagrees with the same value in the MRZ.
Fields missing from the Visual Zone are not flagged.

#### Properties

##### field

> **field**: [`ConsistencyField`](#consistencyfield)

***

### DetectedFace

> **DetectedFace** = `object`

A face found by the platform face detector.

#### Properties

##### box

> **box**: [`Rect`](#rect)

Normalized to the region being judged (the visible preview), origin top-left.

##### captureQuality

> **captureQuality**: `number` \| `null`

iOS only: Apple Vision's capture quality, 0 to 1, for comparing captures.

##### pitch

> **pitch**: `number` \| `null`

##### roll

> **roll**: `number` \| `null`

##### yaw

> **yaw**: `number` \| `null`

Head angles in degrees, or null when the detector does not report them.

***

### DetectedFaces

> **DetectedFaces** = `object`

The input of `checkSelfieQuality`: the faces in the judged region.

#### Properties

##### faces

> **faces**: [`DetectedFace`](#detectedface)[]

##### primaryLuma

> **primaryLuma**: readonly `number`[] \| `null`

64 x 64 luma grid of the largest face, or null when there is no face.

***

### DeviceCapabilities

> **DeviceCapabilities** = `object`

The result of `getDeviceCapabilities()`.

#### Properties

##### cameraAvailable

> **cameraAvailable**: `boolean`

The device has at least one camera.

##### nfcEnabled

> **nfcEnabled**: `boolean`

NFC is switched on. Always equal to `nfcSupported` on iOS, which has no user toggle.

##### nfcSupported

> **nfcSupported**: `boolean`

The device has NFC hardware that can read an Identity Card's Chip.

***

### FaceDetection

> **FaceDetection** = `object`

Faces found in an image, with boxes normalized to it.

#### Properties

##### faces

> **faces**: [`DetectedFace`](#detectedface)[]

##### imageSize

> **imageSize**: [`Size`](#size)

##### primaryLuma

> **primaryLuma**: `number`[] \| `null`

64 x 64 luma grid of the largest face, or null without a face.

***

### FrontSide

> **FrontSide** = `object`

The Visual Zone of an Identity Card's Front Side. A field that could not be read is null.

#### Properties

##### birthDate

> **birthDate**: `string` \| `null`

ISO `YYYY-MM-DD`.

##### diacriticsUnreliable

> **diacriticsUnreliable**: `boolean`

The recognizer cannot read Turkish characters (Ç, Ğ, İ, Ö, Ş, Ü) reliably, so names
have been reduced to A-Z. Set on iOS when Apple Vision has no Turkish support.

##### documentNumber

> **documentNumber**: `string` \| `null`

##### expiryDate

> **expiryDate**: `string` \| `null`

ISO `YYYY-MM-DD`.

##### givenNames

> **givenNames**: `string` \| `null`

Uppercase, separated by single spaces, with Turkish characters unless `diacriticsUnreliable`.

##### idNumber

> **idNumber**: `string` \| `null`

##### nationality

> **nationality**: `string` \| `null`

`TUR` for a Turkish citizen.

##### sex

> **sex**: [`Sex`](#sex-3) \| `null`

##### surname

> **surname**: `string` \| `null`

Uppercase, with Turkish characters unless `diacriticsUnreliable` is set.

***

### IdentityCard

> **IdentityCard** = `object`

One combined reading of an Identity Card from a Card Scan.

#### Properties

##### birthDate

> **birthDate**: `string`

ISO `YYYY-MM-DD`.

##### consistencyFlags

> **consistencyFlags**: [`ConsistencyFlag`](#consistencyflag)[]

##### diacriticsUnreliable

> **diacriticsUnreliable**: `boolean`

Names are reduced to A-Z: Turkish characters may be missing.

##### documentNumber

> **documentNumber**: `string`

##### expiryDate

> **expiryDate**: `string`

ISO `YYYY-MM-DD`.

##### frontSide

> **frontSide**: [`FrontSide`](#frontside-1)

##### givenNames

> **givenNames**: `string`

##### idNumber

> **idNumber**: `string`

From the MRZ, which is protected by check digits (see docs/adr/0005).

##### mrz

> **mrz**: [`IdentityCardMrz`](#identitycardmrz-1)

##### nationality

> **nationality**: `string`

##### sex

> **sex**: [`Sex`](#sex-3)

##### surname

> **surname**: `string`

From the Visual Zone, with Turkish characters; from the MRZ when the Front Side had none.

***

### IdentityCardMrz

> **IdentityCardMrz** = `object`

The MRZ of an Identity Card, read from its Back Side.

#### Properties

##### birthDate

> **birthDate**: `string` \| `null`

ISO `YYYY-MM-DD`, or null when not a real date.

##### checks

> **checks**: `object`

###### birthDate

> **birthDate**: `boolean`

###### composite

> **composite**: `boolean`

###### documentNumber

> **documentNumber**: `boolean`

###### expiryDate

> **expiryDate**: `boolean`

###### identityCard

> **identityCard**: `boolean`

Issuing state is TUR and the document code starts with I (identity card).

###### idNumber

> **idNumber**: `boolean`

##### documentCode

> **documentCode**: `string`

##### documentNumber

> **documentNumber**: `string`

##### expiryDate

> **expiryDate**: `string` \| `null`

ISO `YYYY-MM-DD`, or null when not a real date.

##### givenNames

> **givenNames**: `string`

Given names separated by single spaces.

##### idNumber

> **idNumber**: `string` \| `null`

Null when the optional data does not start with 11 digits.

##### issuingState

> **issuingState**: `string`

##### nationality

> **nationality**: `string`

##### sex

> **sex**: [`Sex`](#sex-3)

##### surname

> **surname**: `string`

##### valid

> **valid**: `boolean`

Every check passed. Only a valid MRZ may be trusted.

***

### ParseFrontSideOptions

> **ParseFrontSideOptions** = `object`

Options for `parseFrontSide`.

#### Properties

##### diacriticsUnreliable?

> `optional` **diacriticsUnreliable?**: `boolean`

See `FrontSide.diacriticsUnreliable`.

***

### ParseMrzOptions

> **ParseMrzOptions** = `object`

Options for `parseMrz`.

#### Properties

##### now?

> `optional` **now?**: `Date`

Reference date used to pick the century of the birth date. Defaults to now.

***

### QualityIssue

> **QualityIssue** = `"noFace"` \| `"multipleFaces"` \| `"faceTooSmall"` \| `"faceTooLarge"` \| `"faceNotCentered"` \| `"headTurned"` \| `"tooDark"` \| `"tooBright"` \| `"blurry"` \| `"lowCaptureQuality"`

Why a Selfie fails its Quality Check, in the order a person should fix them.

***

### RecognizedText

> **RecognizedText** = `object`

Text read from an image, with boxes normalized to it.

#### Properties

##### diacriticsUnreliable

> **diacriticsUnreliable**: `boolean`

The platform recognizer cannot read Turkish characters reliably (see FrontSide).

##### imageSize

> **imageSize**: [`Size`](#size)

##### lines

> **lines**: [`TextLine`](#textline)[]

***

### Rect

> **Rect** = `object`

A rectangle in normalized coordinates (0 to 1) of an image or view, origin top-left.

#### Properties

##### height

> **height**: `number`

##### width

> **width**: `number`

##### x

> **x**: `number`

##### y

> **y**: `number`

***

### SelfieCaptureProps

> **SelfieCaptureProps** = `object`

Props of `SelfieCapture`.

#### Properties

##### locale?

> `optional` **locale?**: [`SelfieLocale`](#selfielocale)

Defaults to `tr`.

##### onCancel

> **onCancel**: () => `void`

The user tapped Cancel.

###### Returns

`void`

##### onComplete

> **onComplete**: (`result`) => `void`

A photo passed the Quality Check.

###### Parameters

###### result

[`SelfieResult`](#selfieresult)

###### Returns

`void`

##### onError?

> `optional` **onError?**: (`error`) => `void`

The camera cannot be used. Permission refusals are shown on screen instead.

###### Parameters

###### error

[`TckkError`](#tckkerror)

###### Returns

`void`

##### strings?

> `optional` **strings?**: `Partial`\<`Omit`\<[`SelfieStrings`](#selfiestrings), `"issues"`\>\> & `object`

###### Type Declaration

###### issues?

> `optional` **issues?**: `Partial`\<[`SelfieStrings`](#selfiestrings)\[`"issues"`\]\>

##### style?

> `optional` **style?**: `StyleProp`\<`ViewStyle`\>

##### theme?

> `optional` **theme?**: `Partial`\<[`CaptureTheme`](#capturetheme)\>

##### thresholds?

> `optional` **thresholds?**: `Partial`\<[`SelfieQualityThresholds`](#selfiequalitythresholds)\>

***

### SelfieLocale

> **SelfieLocale** = `"tr"` \| `"en"`

Languages `SelfieCapture` ships texts for.

***

### SelfieQuality

> **SelfieQuality** = `object`

The result of the Selfie Quality Check.

#### Properties

##### brightness

> **brightness**: `number` \| `null`

Mean luma of the face, 0 to 1. Null without a face.

##### face

> **face**: [`DetectedFace`](#detectedface) \| `null`

The face that was judged, or null when there was not exactly one.

##### issues

> **issues**: [`QualityIssue`](#qualityissue)[]

Every failed criterion, most important first. Empty when passed.

##### passed

> **passed**: `boolean`

##### sharpness

> **sharpness**: `number` \| `null`

Laplacian variance of the face grid. Null without a face.

***

### SelfieQualityThresholds

> **SelfieQualityThresholds** = `object`

Limits of the Selfie Quality Check. See `DEFAULT_SELFIE_THRESHOLDS`.

#### Properties

##### maxBrightness

> **maxBrightness**: `number`

##### maxCenterOffset

> **maxCenterOffset**: `number`

Largest distance of the face center from the frame center, as a fraction of the frame.

##### maxFaceWidth

> **maxFaceWidth**: `number`

##### maxHeadAngle

> **maxHeadAngle**: `number`

Largest allowed yaw, pitch or roll, in degrees.

##### minBrightness

> **minBrightness**: `number`

##### minCaptureQuality

> **minCaptureQuality**: `number` \| `null`

iOS only, off by default: Apple meant the score for comparing captures, not as a cut-off.

##### minFaceWidth

> **minFaceWidth**: `number`

Face width as a fraction of the frame width.

##### minSharpness

> **minSharpness**: `number`

***

### SelfieResult

> **SelfieResult** = `object`

What `SelfieCapture` returns.

#### Properties

##### image

> **image**: [`CapturedImage`](#capturedimage)

The Selfie: an upright photo in the SDK's capture folder (see `clearCaptures()`).

##### quality

> **quality**: [`SelfieQuality`](#selfiequality)

The Quality Check of that photo. It passed.

***

### SelfieStrings

> **SelfieStrings** = `object`

Every text the Selfie screen shows. Override any of them with the `strings` prop.

#### Properties

##### cancel

> **cancel**: `string`

##### holdStill

> **holdStill**: `string`

##### issues

> **issues**: `Record`\<[`QualityIssue`](#qualityissue), `string`\>

The hint for each failed Quality Check, shown one at a time.

##### openSettings

> **openSettings**: `string`

##### permissionBody

> **permissionBody**: `string`

##### permissionTitle

> **permissionTitle**: `string`

***

### Sex

> **Sex** = `"female"` \| `"male"` \| `"unspecified"`

The holder's sex, from the MRZ's `F`, `M` or `<`.

***

### Size

> **Size** = `object`

A width and height, in points or pixels depending on context.

#### Properties

##### height

> **height**: `number`

##### width

> **width**: `number`

***

### TckkErrorCode

> **TckkErrorCode** = `"UNSUPPORTED_PLATFORM"` \| `"NATIVE_FAILURE"` \| `"MRZ_FORMAT_INVALID"` \| `"CANCELLED"` \| `"NFC_UNAVAILABLE"` \| `"NFC_DISABLED"` \| `"NFC_SESSION_BUSY"` \| `"NFC_TIMEOUT"` \| `"NFC_TAG_LOST"` \| `"NFC_UNSUPPORTED_TAG"` \| `"CAMERA_PERMISSION_DENIED"` \| `"CAMERA_UNAVAILABLE"` \| `"CAPTURE_FAILED"` \| `"IMAGE_UNREADABLE"`

Every failure the SDK reports. Codes are added as capabilities land;
messages must never contain values read from an Identity Card.

***

### TextLine

> **TextLine** = `object`

One line of text found by the platform's text recognizer, with its normalized box.

#### Properties

##### box

> **box**: [`Rect`](#rect)

##### text

> **text**: `string`

## Variables

### CameraView

> `const` **CameraView**: `ForwardRefExoticComponent`\<`ViewProps` & `object` & `RefAttributes`\<[`CameraViewHandle`](#cameraviewhandle)\>\>

The SDK's camera preview (CameraX on Android, AVFoundation on iOS). The preview fills the
view and is centered, with the 4:3 field of view of the photos and frames it produces.
Portrait orientation only.

***

### CARD\_SCAN\_STRINGS

> `const` **CARD\_SCAN\_STRINGS**: `Record`\<[`CardScanLocale`](#cardscanlocale), [`CardScanStrings`](#cardscanstrings)\>

`CardScan` texts in Turkish and English. Override any of them with the `strings` prop.

***

### DEFAULT\_CAPTURE\_THEME

> `const` **DEFAULT\_CAPTURE\_THEME**: [`CaptureTheme`](#capturetheme)

The theme `CardScan` and `SelfieCapture` use for anything the `theme` prop leaves out.

***

### DEFAULT\_CARD\_SCAN\_THEME

> `const` **DEFAULT\_CARD\_SCAN\_THEME**: [`CardScanTheme`](#cardscantheme) = `DEFAULT_CAPTURE_THEME`

The theme `CardScan` uses for anything the `theme` prop leaves out.

***

### DEFAULT\_SELFIE\_THRESHOLDS

> `const` **DEFAULT\_SELFIE\_THRESHOLDS**: [`SelfieQualityThresholds`](#selfiequalitythresholds)

Defaults from the plan. Brightness and sharpness still need calibration (docs/spikes/0003).

***

### SELFIE\_STRINGS

> `const` **SELFIE\_STRINGS**: `Record`\<[`SelfieLocale`](#selfielocale), [`SelfieStrings`](#selfiestrings)\>

`SelfieCapture` texts in Turkish and English, including one hint per Quality Check issue.
Override any of them with the `strings` prop.

## Functions

### CardScan()

> **CardScan**(`props`): `Element`

A full-screen, guided Card Scan: the Front Side first, then the Back Side. Each side is
captured automatically once it reads well; the result combines both (see IdentityCard).
Everything happens on the device.

#### Parameters

##### props

[`CardScanProps`](#cardscanprops)

#### Returns

`Element`

***

### checkSelfieImage()

> **checkSelfieImage**(`uri`, `thresholds?`): `Promise`\<[`SelfieQuality`](#selfiequality)\>

The Quality Check of a Selfie photo taken by the app's own camera. The whole image is
the frame: the face must be centered in it.

#### Parameters

##### uri

`string`

##### thresholds?

`Partial`\<[`SelfieQualityThresholds`](#selfiequalitythresholds)\> = `{}`

#### Returns

`Promise`\<[`SelfieQuality`](#selfiequality)\>

***

### checkSelfieQuality()

> **checkSelfieQuality**(`detected`, `thresholds?`): [`SelfieQuality`](#selfiequality)

The Quality Check of a Selfie: the same rules and thresholds on every platform.

#### Parameters

##### detected

[`DetectedFaces`](#detectedfaces)

##### thresholds?

`Partial`\<[`SelfieQualityThresholds`](#selfiequalitythresholds)\> = `{}`

#### Returns

[`SelfieQuality`](#selfiequality)

***

### clearCaptures()

> **clearCaptures**(): `Promise`\<`void`\>

Deletes every photo the SDK saved in its capture folder. Call it once you are done with them.

#### Returns

`Promise`\<`void`\>

***

### cropImage()

> **cropImage**(`_uri`, `_rect`): `Promise`\<[`CapturedImage`](#capturedimage)\>

Crops an image file to a rectangle normalized to the image (0 to 1). The crop is saved
in the capture folder.

#### Parameters

##### \_uri

`string`

##### \_rect

[`Rect`](#rect)

#### Returns

`Promise`\<[`CapturedImage`](#capturedimage)\>

***

### detectFaces()

> **detectFaces**(`_uri`): `Promise`\<[`FaceDetection`](#facedetection)\>

Finds faces in an image file on the device, with head angles and a luma sample of the
largest face. Pass the result to `checkSelfieQuality` via `checkSelfieImage`.

#### Parameters

##### \_uri

`string`

#### Returns

`Promise`\<[`FaceDetection`](#facedetection)\>

***

### experimental\_runChipProbe()

> **experimental\_runChipProbe**(`options?`): `Promise`\<[`ChipProbeReport`](#chipprobereport)\>

EXPERIMENTAL, for the M1 feasibility spike only (docs/adr/0004).
Asks the user to hold an Identity Card to the phone and records which applications and
security protocols its Chip exposes. Reads no personal data; the report is safe to share.

#### Parameters

##### options?

[`ChipProbeOptions`](#chipprobeoptions) = `{}`

#### Returns

`Promise`\<[`ChipProbeReport`](#chipprobereport)\>

***

### findValidMrz()

> **findValidMrz**(`lines`, `options?`): [`IdentityCardMrz`](#identitycardmrz-1) \| `null`

Looks for three consecutive rows that form a valid Identity Card MRZ.
Returns null unless every check digit passes: an MRZ that fails a check is never returned.

#### Parameters

##### lines

readonly [`TextLine`](#textline)[]

##### options?

[`ParseMrzOptions`](#parsemrzoptions) = `{}`

#### Returns

[`IdentityCardMrz`](#identitycardmrz-1) \| `null`

***

### getCameraPermission()

> **getCameraPermission**(): `Promise`\<[`CameraPermission`](#camerapermission)\>

The camera permission, without asking for it.

#### Returns

`Promise`\<[`CameraPermission`](#camerapermission)\>

***

### getDeviceCapabilities()

> **getDeviceCapabilities**(): `Promise`\<[`DeviceCapabilities`](#devicecapabilities)\>

What this device can do: NFC hardware and whether it is switched on.
Throws `UNSUPPORTED_PLATFORM` outside Android and iOS.

#### Returns

`Promise`\<[`DeviceCapabilities`](#devicecapabilities)\>

***

### isTckkError()

> **isTckkError**(`value`): `value is TckkError`

True when `value` is an error from this SDK.

#### Parameters

##### value

`unknown`

#### Returns

`value is TckkError`

***

### parseFrontSide()

> **parseFrontSide**(`lines`, `options?`): [`FrontSide`](#frontside-1)

Reads the Visual Zone from the text lines of a Front Side, in card coordinates.

Each value is found under its printed label. Where a label was not recognized, fields
with a distinctive shape are still found: a checksum-valid ID Number anywhere, a Document
Number by its shape, and dates by order (the earliest is the birth date, the latest the
expiry). Names are only taken from under their labels.

#### Parameters

##### lines

readonly [`TextLine`](#textline)[]

##### options?

[`ParseFrontSideOptions`](#parsefrontsideoptions) = `{}`

#### Returns

[`FrontSide`](#frontside-1)

***

### parseMrz()

> **parseMrz**(`lines`, `options?`): [`IdentityCardMrz`](#identitycardmrz-1)

Parses and validates the MRZ of an Identity Card from three OCR'd lines.
Lines are normalized and look-alike characters corrected before check digits are verified.

Throws `TckkError` with code `MRZ_FORMAT_INVALID` when the lines are not a TD1 MRZ.

#### Parameters

##### lines

readonly `string`[]

##### options?

[`ParseMrzOptions`](#parsemrzoptions) = `{}`

#### Returns

[`IdentityCardMrz`](#identitycardmrz-1)

***

### readBackSide()

> **readBackSide**(`uri`, `options?`): `Promise`\<[`IdentityCardMrz`](#identitycardmrz-1) \| `null`\>

Reads the MRZ from a photo of the Back Side, for apps that take their own photos.
Resolves null unless an MRZ passing every check digit was found.

#### Parameters

##### uri

`string`

##### options?

[`ParseMrzOptions`](#parsemrzoptions) = `{}`

#### Returns

`Promise`\<[`IdentityCardMrz`](#identitycardmrz-1) \| `null`\>

***

### readFrontSide()

> **readFrontSide**(`uri`): `Promise`\<[`FrontSide`](#frontside-1)\>

Reads the Visual Zone from a photo of the Front Side, for apps that take their own photos.
Works best when the card fills the image.

#### Parameters

##### uri

`string`

#### Returns

`Promise`\<[`FrontSide`](#frontside-1)\>

***

### recognizeText()

> **recognizeText**(`_uri`): `Promise`\<[`RecognizedText`](#recognizedtext)\>

Recognizes the text in an image file on the device. Boxes are normalized to the image.

#### Parameters

##### \_uri

`string`

#### Returns

`Promise`\<[`RecognizedText`](#recognizedtext)\>

***

### requestCameraPermission()

> **requestCameraPermission**(): `Promise`\<[`CameraPermission`](#camerapermission)\>

Asks for the camera permission if the user has not answered yet, then returns it.

#### Returns

`Promise`\<[`CameraPermission`](#camerapermission)\>

***

### SelfieCapture()

> **SelfieCapture**(`props`): `Element`

A full-screen Selfie capture with the front camera. The photo is taken automatically once
live frames pass the Quality Check, and kept only if the photo itself passes too.
No face matching and no liveness: it only judges whether the photo is usable.

#### Parameters

##### props

[`SelfieCaptureProps`](#selfiecaptureprops)

#### Returns

`Element`

***

### validateIdNumber()

> **validateIdNumber**(`value`): `boolean`

Validates the structure and checksum of an ID Number (T.C. Kimlik No).

Rules: 11 digits, the first is not 0, and
- digit 10 = ((d1 + d3 + d5 + d7 + d9) * 7 - (d2 + d4 + d6 + d8)) mod 10
- digit 11 = (d1 + ... + d10) mod 10

A valid checksum does not mean the number belongs to anyone.

#### Parameters

##### value

`string`

#### Returns

`boolean`
