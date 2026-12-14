import { fromHex } from '../../bytes';
import { SimulatedChip } from '../../__fixtures__/simulatedChip';
import { ICAO_LDS1_AID } from '../knownIdentifiers';
import { parseCardAccess, parseEfDir, runChipProbe } from '../runChipProbe';

// Synthetic EF.CardAccess: one PACEInfo (ECDH generic mapping, AES-128, v2, brainpoolP256r1).
const CARD_ACCESS = '31143012060A04007F0007020204020202010202010D';
// Synthetic EF.DIR: the ICAO application labelled "eMRTD", plus an unknown application.
const EF_DIR_ICAO = '61104F07A00000024710015005654D525444';
const EF_DIR_OTHER = '610A4F08D276000001020304';
const CHALLENGE = 'C0FFEE00C0FFEE11';

describe('runChipProbe', () => {
  it('reports applications, EF.DIR and security protocols of a passport-like chip', async () => {
    const chip = new SimulatedChip({
      efDir: { transparent: EF_DIR_ICAO + EF_DIR_OTHER },
      efCardAccess: CARD_ACCESS,
      applications: [ICAO_LDS1_AID, 'D276000001020304'],
      challenge: CHALLENGE,
    });

    const { findings, aborted } = await runChipProbe(chip);

    expect(aborted).toBeNull();
    expect(findings.masterFileSelectable).toBe(true);
    expect(findings.efDirApplications).toEqual([
      { aid: ICAO_LDS1_AID, label: 'eMRTD' },
      { aid: 'D276000001020304', label: null },
    ]);
    expect(findings.cardAccess).toEqual([
      {
        oid: '0.4.0.127.0.7.2.2.4.2.2',
        name: 'PACE ECDH generic mapping AES-128',
        version: 2,
        parameterId: 13,
        parameterName: 'brainpoolP256r1',
      },
    ]);
    expect(findings.efAtrInfoLength).toBeNull();
    expect(
      findings.applications.filter((a) => a.selectable).map((a) => a.aid)
    ).toEqual([ICAO_LDS1_AID, 'D276000001020304']);
    expect(findings.icao).toEqual({
      efComSelectSw: '9000',
      efComReadSw: '6982',
      getChallengeSw: '9000',
      challengeLength: 8,
    });
  });

  it('never puts response data into the report', async () => {
    const chip = new SimulatedChip({
      efCardAccess: CARD_ACCESS,
      applications: [ICAO_LDS1_AID],
      icaoRequiresAuthentication: false,
      challenge: CHALLENGE,
    });
    const report = JSON.stringify(await runChipProbe(chip));
    expect(report).not.toContain(CHALLENGE);
    expect(report).not.toContain('600A5F01'); // EF.COM header bytes
    expect(report).toContain('"efComReadSw":"9000"');
  });

  it('reads EF.DIR stored as records', async () => {
    const chip = new SimulatedChip({
      efDir: { records: [EF_DIR_ICAO, EF_DIR_OTHER] },
    });
    const { findings } = await runChipProbe(chip);
    expect(findings.efDirApplications?.map((a) => a.aid)).toEqual([
      ICAO_LDS1_AID,
      'D276000001020304',
    ]);
  });

  it('reads files across several READ BINARY chunks', async () => {
    const chip = new SimulatedChip({
      efCardAccess: CARD_ACCESS,
      chunkSize: 5,
    });
    const { findings, steps } = await runChipProbe(chip);
    expect(findings.cardAccess).toHaveLength(1);
    expect(
      steps.filter((s) => s.name.startsWith('READ BINARY EF.CardAccess'))
    ).toHaveLength(5);
  });

  it('retries SELECT with FCI when the card requires it', async () => {
    const chip = new SimulatedChip({
      applications: [ICAO_LDS1_AID],
      requireFci: [ICAO_LDS1_AID],
    });
    const { findings } = await runChipProbe(chip);
    expect(findings.applications[0]).toMatchObject({
      aid: ICAO_LDS1_AID,
      selectable: true,
      sw: '9000',
    });
  });

  it('reports a card with none of the candidate applications', async () => {
    const { findings, aborted } = await runChipProbe(new SimulatedChip());
    expect(aborted).toBeNull();
    expect(findings.efDirApplications).toBeNull();
    expect(findings.cardAccess).toBeNull();
    expect(findings.applications.every((a) => !a.selectable)).toBe(true);
    expect(findings.icao).toBeNull();
  });

  it('returns partial results when the card is moved away', async () => {
    const chip = new SimulatedChip({
      efCardAccess: CARD_ACCESS,
      loseTagAtCommand: 7,
    });
    const { findings, steps, aborted } = await runChipProbe(chip);
    expect(aborted).toBe('NFC_TAG_LOST');
    expect(steps).toHaveLength(6);
    expect(findings.masterFileSelectable).toBe(true);
  });
});

describe('parsers on malformed input', () => {
  it('return null instead of throwing', () => {
    expect(parseEfDir(fromHex('6110AA'))).toBeNull();
    expect(parseCardAccess(fromHex('3005'))).toBeNull();
    expect(parseCardAccess(fromHex('3000'))).toBeNull();
  });
});
