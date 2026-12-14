/**
 * Identifiers the probe tries or recognizes. They are HYPOTHESES from other eID and travel
 * document standards: the Identity Card is not assumed to implement any of them (docs/adr/0004).
 *
 * Keep CANDIDATE_APPLICATIONS in sync with the iOS select-identifiers list in
 * example/ios/TckkExample/Info.plist: iOS only reports cards that answer one of those AIDs.
 */
export const ICAO_LDS1_AID = 'A0000002471001';

export const CANDIDATE_APPLICATIONS: readonly { aid: string; name: string }[] =
  [
    { aid: ICAO_LDS1_AID, name: 'ICAO 9303 eMRTD (LDS1)' },
    { aid: 'A0000002472001', name: 'ICAO 9303 LDS2 travel records' },
    { aid: 'E80704007F00070302', name: 'BSI TR-03110 eID' },
    { aid: 'A000000167455349474E', name: 'CEN 14890 / BSI eSign' },
    { aid: 'A000000063504B43532D3135', name: 'PKCS#15' },
    { aid: 'E828BD080F', name: 'ISO/IEC 7816-15 CIA' },
  ];

const BSI = '0.4.0.127.0.7.2.2';

const PROTOCOL_FAMILIES: Record<string, string> = {
  [`${BSI}.1`]: 'Chip Authentication public key',
  [`${BSI}.2`]: 'Terminal Authentication',
  [`${BSI}.3`]: 'Chip Authentication',
  [`${BSI}.4`]: 'PACE',
  '2.23.136.1.1.5': 'Active Authentication info',
};

const PACE_MAPPINGS: Record<string, string> = {
  '1': 'DH generic mapping',
  '2': 'ECDH generic mapping',
  '3': 'DH integrated mapping',
  '4': 'ECDH integrated mapping',
  '6': 'ECDH chip authentication mapping',
};

const CIPHERS: Record<string, string> = {
  '1': '3DES',
  '2': 'AES-128',
  '3': 'AES-192',
  '4': 'AES-256',
};

/** Human-readable name of a SecurityInfo protocol OID, or null if unrecognized. */
export function describeProtocolOid(oid: string): string | null {
  for (const [prefix, family] of Object.entries(PROTOCOL_FAMILIES)) {
    if (oid === prefix) return family;
    if (!oid.startsWith(`${prefix}.`)) continue;
    const [mapping = '', cipher = ''] = oid.slice(prefix.length + 1).split('.');
    if (family === 'PACE') {
      const parts = [PACE_MAPPINGS[mapping], CIPHERS[cipher]].filter(Boolean);
      return parts.length ? `PACE ${parts.join(' ')}` : family;
    }
    return family;
  }
  return null;
}

/** BSI TR-03110 standardized domain parameter IDs. */
export const STANDARD_DOMAIN_PARAMETERS: Record<number, string> = {
  0: '1024-bit MODP, 160-bit subgroup',
  1: '2048-bit MODP, 224-bit subgroup',
  2: '2048-bit MODP, 256-bit subgroup',
  8: 'NIST P-192',
  9: 'brainpoolP192r1',
  10: 'NIST P-224',
  11: 'brainpoolP224r1',
  12: 'NIST P-256',
  13: 'brainpoolP256r1',
  14: 'brainpoolP320r1',
  15: 'NIST P-384',
  16: 'brainpoolP384r1',
  17: 'brainpoolP512r1',
  18: 'NIST P-521',
};
