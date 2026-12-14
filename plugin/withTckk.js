// @ts-check
/**
 * Expo config plugin for react-native-tckk.
 *
 * iOS: adds the camera and NFC usage texts, the Tag Reading entitlement and the AIDs the Chip
 * may answer (iOS only reports ISO 7816 cards that answer one of them).
 * Android: nothing to do; the library manifest already declares the camera and NFC.
 *
 * It only edits the static `ios.infoPlist` and `ios.entitlements` config, so the library
 * does not depend on `expo`.
 */

/** Keep in sync with CANDIDATE_APPLICATIONS in src/chip/probe/knownIdentifiers.ts (a test checks). */
const DEFAULT_AIDS = [
  'A0000002471001',
  'A0000002472001',
  'E80704007F00070302',
  'A000000167455349474E',
  'A000000063504B43532D3135',
  'E828BD080F',
];

const DEFAULT_NFC_USAGE =
  'Reads the chip of your identity card. Nothing is stored or sent anywhere.';

const DEFAULT_CAMERA_USAGE =
  'Scans your identity card. Images stay on this device.';

const SELECT_IDENTIFIERS =
  'com.apple.developer.nfc.readersession.iso7816.select-identifiers';
const READER_FORMATS = 'com.apple.developer.nfc.readersession.formats';

/** @param {string[]} values */
const unique = (values) => [...new Set(values)];

/** @param {string} aid */
function normalizeAid(aid) {
  const upper = aid.toUpperCase();
  // ISO/IEC 7816-4: an AID is 5 to 16 bytes.
  if (!/^(?:[0-9A-F]{2}){5,16}$/.test(upper)) {
    throw new Error(
      `react-native-tckk: "${aid}" is not a valid AID (5 to 16 bytes in hex).`
    );
  }
  return upper;
}

/**
 * @param {import('./withTckk').ExpoConfigLike} config
 * @param {import('./withTckk').TckkPluginOptions} [options]
 * @returns {import('./withTckk').ExpoConfigLike}
 */
function withTckk(config, options = {}) {
  const ios = config.ios ?? {};
  const infoPlist = ios.infoPlist ?? {};
  const entitlements = ios.entitlements ?? {};

  const aids = unique(
    [
      ...(infoPlist[SELECT_IDENTIFIERS] ?? []),
      ...DEFAULT_AIDS,
      ...(options.additionalAids ?? []),
    ].map(normalizeAid)
  );

  return {
    ...config,
    ios: {
      ...ios,
      infoPlist: {
        ...infoPlist,
        NSCameraUsageDescription:
          options.cameraUsageDescription ??
          infoPlist.NSCameraUsageDescription ??
          DEFAULT_CAMERA_USAGE,
        NFCReaderUsageDescription:
          options.nfcUsageDescription ??
          infoPlist.NFCReaderUsageDescription ??
          DEFAULT_NFC_USAGE,
        [SELECT_IDENTIFIERS]: aids,
      },
      entitlements: {
        ...entitlements,
        [READER_FORMATS]: unique([
          ...(entitlements[READER_FORMATS] ?? []),
          'TAG',
        ]),
      },
    },
  };
}

module.exports = withTckk;
module.exports.DEFAULT_AIDS = DEFAULT_AIDS;
