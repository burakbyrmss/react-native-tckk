import withTckk from '../../plugin/withTckk';
import { CANDIDATE_APPLICATIONS } from '../chip/probe/knownIdentifiers';

const SELECT_IDENTIFIERS =
  'com.apple.developer.nfc.readersession.iso7816.select-identifiers';
const READER_FORMATS = 'com.apple.developer.nfc.readersession.formats';

describe('Expo config plugin', () => {
  it('defaults to exactly the chip probe candidate AIDs', () => {
    // iOS only reports cards that answer a listed AID, so the lists must match.
    expect([...withTckk.DEFAULT_AIDS].sort()).toEqual(
      CANDIDATE_APPLICATIONS.map((a) => a.aid).sort()
    );
  });

  it('adds usage texts, AIDs and the Tag Reading entitlement', () => {
    const config = withTckk({ name: 'app' });
    expect(config.name).toBe('app');
    expect(config.ios?.infoPlist?.NSCameraUsageDescription).toEqual(
      expect.any(String)
    );
    expect(config.ios?.infoPlist?.NFCReaderUsageDescription).toEqual(
      expect.any(String)
    );
    expect(config.ios?.infoPlist?.[SELECT_IDENTIFIERS]).toEqual(
      withTckk.DEFAULT_AIDS
    );
    expect(config.ios?.entitlements?.[READER_FORMATS]).toEqual(['TAG']);
  });

  it('keeps existing values, merges extra AIDs and removes duplicates', () => {
    const config = withTckk(
      {
        ios: {
          bundleIdentifier: 'x',
          infoPlist: { [SELECT_IDENTIFIERS]: ['d2760000850101'], Other: 1 },
          entitlements: { [READER_FORMATS]: ['NDEF', 'TAG'], Other: true },
        },
      },
      {
        nfcUsageDescription: 'Custom text',
        cameraUsageDescription: 'Custom camera text',
        additionalAids: ['A0000002471001', 'D276000001020304'],
      }
    );
    const ios = config.ios!;
    expect(ios.bundleIdentifier).toBe('x');
    expect(ios.infoPlist?.Other).toBe(1);
    expect(ios.infoPlist?.NFCReaderUsageDescription).toBe('Custom text');
    expect(ios.infoPlist?.NSCameraUsageDescription).toBe('Custom camera text');
    expect(ios.infoPlist?.[SELECT_IDENTIFIERS]).toEqual([
      'D2760000850101',
      ...withTckk.DEFAULT_AIDS,
      'D276000001020304',
    ]);
    expect(ios.entitlements).toEqual({
      [READER_FORMATS]: ['NDEF', 'TAG'],
      Other: true,
    });
  });

  it('keeps usage descriptions the app already set', () => {
    const config = withTckk({
      ios: {
        infoPlist: {
          NFCReaderUsageDescription: 'Existing',
          NSCameraUsageDescription: 'Existing camera',
        },
      },
    });
    expect(config.ios?.infoPlist?.NFCReaderUsageDescription).toBe('Existing');
    expect(config.ios?.infoPlist?.NSCameraUsageDescription).toBe(
      'Existing camera'
    );
  });

  it.each(['A00000', 'ZZ00000247100100', 'A0000002471'])(
    'rejects the invalid AID %p',
    (aid) => {
      expect(() => withTckk({}, { additionalAids: [aid] })).toThrow(
        /not a valid AID/
      );
    }
  );
});
