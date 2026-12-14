import { isTckkError, type TckkErrorCode } from '../../core/errors';
import {
  describeStatusWord,
  getChallenge,
  parseResponse,
  readBinary,
  readRecord,
  selectApplication,
  selectFile,
  selectMasterFile,
  statusWordHex,
  SW_OK,
  type ResponseApdu,
} from '../apdu';
import { concatBytes, fromHex, toHex } from '../bytes';
import { decodeOid, decodeUnsigned, parseTlv, readTlvHeader } from '../tlv';
import type { ApduTransport } from '../transport';
import {
  CANDIDATE_APPLICATIONS,
  describeProtocolOid,
  ICAO_LDS1_AID,
  STANDARD_DOMAIN_PARAMETERS,
} from './knownIdentifiers';
import type {
  ChipProbeFindings,
  ChipProbeStep,
  ChipSecurityInfo,
} from './types';

const EF_DIR = 0x2f00;
const EF_ATR_INFO = 0x2f01;
const EF_CARD_ACCESS = 0x011c;
const EF_COM = 0x011e;
const MAX_FILE_LENGTH = 4096;
const MAX_RECORDS = 16;

/** Records every exchange as status word and length only. */
class Recorder {
  readonly steps: ChipProbeStep[] = [];

  constructor(private readonly transport: ApduTransport) {}

  async send(name: string, command: Uint8Array): Promise<ResponseApdu> {
    const response = parseResponse(await this.transport.transceive(command));
    this.steps.push({
      name,
      command: toHex(command),
      sw: statusWordHex(response.sw),
      meaning: describeStatusWord(response.sw),
      responseLength: response.data.length,
    });
    return response;
  }
}

export type ChipProbeResult = {
  steps: ChipProbeStep[];
  findings: ChipProbeFindings;
  aborted: TckkErrorCode | null;
};

function abortCode(error: unknown): TckkErrorCode {
  return isTckkError(error) ? error.code : 'NATIVE_FAILURE';
}

function emptyFindings(): ChipProbeFindings {
  return {
    masterFileSelectable: false,
    efDirApplications: null,
    cardAccess: null,
    efAtrInfoLength: null,
    applications: [],
    icao: null,
  };
}

/**
 * Runs read-only discovery against a Chip: which files and applications exist, and which
 * security protocols the card advertises. Never authenticates and never reads personal files.
 * A transport failure ends the probe early; everything learned until then is still returned.
 */
export async function runChipProbe(
  transport: ApduTransport
): Promise<ChipProbeResult> {
  const recorder = new Recorder(transport);
  const findings = emptyFindings();
  try {
    await probe(recorder, findings);
    return { steps: recorder.steps, findings, aborted: null };
  } catch (error) {
    return { steps: recorder.steps, findings, aborted: abortCode(error) };
  }
}

async function probe(
  recorder: Recorder,
  findings: ChipProbeFindings
): Promise<void> {
  const masterFile = await recorder.send('SELECT MF', selectMasterFile());
  findings.masterFileSelectable = masterFile.sw === SW_OK;

  const efDir = await readElementaryFile(recorder, 'EF.DIR', EF_DIR, false);
  findings.efDirApplications = efDir && parseEfDir(efDir);

  await recorder.send('SELECT MF', selectMasterFile());
  const cardAccess = await readElementaryFile(
    recorder,
    'EF.CardAccess',
    EF_CARD_ACCESS,
    true
  );
  findings.cardAccess = cardAccess && parseCardAccess(cardAccess);

  await recorder.send('SELECT MF', selectMasterFile());
  const atrInfo = await readElementaryFile(
    recorder,
    'EF.ATR/INFO',
    EF_ATR_INFO,
    false
  );
  findings.efAtrInfoLength = atrInfo?.length ?? null;

  const listed = (findings.efDirApplications ?? []).map(({ aid }) => ({
    aid,
    name: 'listed in EF.DIR',
  }));
  const seen = new Set<string>();
  for (const candidate of [...CANDIDATE_APPLICATIONS, ...listed]) {
    if (seen.has(candidate.aid)) continue;
    seen.add(candidate.aid);

    const response = await selectAid(recorder, candidate.aid, candidate.name);
    const selectable =
      response.sw === SW_OK || (response.sw & 0xff00) === 0x6100;
    findings.applications.push({
      aid: candidate.aid,
      name: candidate.name,
      selectable,
      sw: statusWordHex(response.sw),
    });
    if (selectable && candidate.aid === ICAO_LDS1_AID) {
      findings.icao = await probeIcaoApplication(recorder);
    }
  }
}

async function selectAid(
  recorder: Recorder,
  aid: string,
  name: string
): Promise<ResponseApdu> {
  const bytes = fromHex(aid);
  const response = await recorder.send(
    `SELECT AID ${name}`,
    selectApplication(bytes, false)
  );
  // Some cards insist on returning the FCI.
  if ([0x6a86, 0x6a87, 0x6700].includes(response.sw)) {
    return recorder.send(
      `SELECT AID ${name} (with FCI)`,
      selectApplication(bytes, true)
    );
  }
  return response;
}

/**
 * Probes the ICAO application without authenticating. EF.COM only lists which data groups
 * exist; reading it is attempted to learn whether access control is enforced.
 */
async function probeIcaoApplication(
  recorder: Recorder
): Promise<NonNullable<ChipProbeFindings['icao']>> {
  const select = await recorder.send('SELECT EF.COM', selectFile(EF_COM));
  const read =
    select.sw === SW_OK
      ? await recorder.send('READ BINARY EF.COM header', readBinary(0, 4))
      : null;
  const challenge = await recorder.send('GET CHALLENGE', getChallenge());
  return {
    efComSelectSw: statusWordHex(select.sw),
    efComReadSw: read && statusWordHex(read.sw),
    getChallengeSw: statusWordHex(challenge.sw),
    challengeLength: challenge.data.length,
  };
}

/**
 * Selects an EF under the current DF and reads it as a transparent or record file.
 * `singleTlv`: the file is one TLV object, so its header gives the exact length.
 * Otherwise (e.g. EF.DIR holds several templates) reading stops at a short chunk or end of file.
 */
async function readElementaryFile(
  recorder: Recorder,
  name: string,
  fileId: number,
  singleTlv: boolean
): Promise<Uint8Array | null> {
  const select = await recorder.send(`SELECT ${name}`, selectFile(fileId));
  if (select.sw !== SW_OK) return null;

  const transparent = await readTransparent(recorder, name, singleTlv);
  if (transparent.sw === 0x6981) {
    return readRecords(recorder, name);
  }
  return transparent.data.length > 0 ? transparent.data : null;
}

async function readTransparent(
  recorder: Recorder,
  name: string,
  singleTlv: boolean
): Promise<{ data: Uint8Array; sw: number }> {
  let data: Uint8Array = new Uint8Array(0);
  let le = 0x00;
  let lastSw = SW_OK;
  let retriedLength = false;

  while (data.length < MAX_FILE_LENGTH) {
    const response = await recorder.send(
      `READ BINARY ${name} @${data.length}`,
      readBinary(data.length, le)
    );
    lastSw = response.sw;
    if ((response.sw & 0xff00) === 0x6c00 && !retriedLength) {
      le = response.sw & 0xff;
      retriedLength = true;
      continue;
    }
    if (response.sw !== SW_OK && response.sw !== 0x6282) break;

    data = concatBytes(data, response.data);
    retriedLength = false;
    const total = singleTlv ? totalTlvLength(data) : null;
    const done =
      response.sw === 0x6282 ||
      response.data.length === 0 ||
      (total !== null
        ? data.length >= total
        : response.data.length < (le || 256));
    if (done) {
      return { data: total !== null ? data.slice(0, total) : data, sw: lastSw };
    }
    le = 0x00;
  }
  return { data, sw: lastSw };
}

async function readRecords(
  recorder: Recorder,
  name: string
): Promise<Uint8Array | null> {
  let data: Uint8Array = new Uint8Array(0);
  for (let record = 1; record <= MAX_RECORDS; record++) {
    const response = await recorder.send(
      `READ RECORD ${name} #${record}`,
      readRecord(record)
    );
    if (response.sw !== SW_OK) break;
    data = concatBytes(data, response.data);
  }
  return data.length > 0 ? data : null;
}

function totalTlvLength(data: Uint8Array): number | null {
  try {
    const header = readTlvHeader(data);
    return header.headerLength + header.valueLength;
  } catch {
    return null;
  }
}

/** EF.DIR: application templates (tag 61) holding an AID (4F) and optional label (50). */
export function parseEfDir(
  bytes: Uint8Array
): { aid: string; label: string | null }[] | null {
  try {
    return parseTlv(bytes)
      .filter((tlv) => tlv.tag === 0x61)
      .flatMap((template) => {
        const aid = template.children.find((c) => c.tag === 0x4f);
        const label = template.children.find((c) => c.tag === 0x50);
        return aid
          ? [
              {
                aid: toHex(aid.value),
                label: label ? String.fromCharCode(...label.value) : null,
              },
            ]
          : [];
      });
  } catch {
    return null;
  }
}

/** EF.CardAccess: SET OF SecurityInfo { protocol OID, version INTEGER, [parameterId INTEGER] }. */
export function parseCardAccess(bytes: Uint8Array): ChipSecurityInfo[] | null {
  try {
    const [set] = parseTlv(bytes);
    if (!set || set.tag !== 0x31) return null;
    return set.children
      .filter((info) => info.tag === 0x30)
      .flatMap((info) => {
        const [oid, ...rest] = info.children;
        if (!oid || oid.tag !== 0x06) return [];
        const integers = rest
          .filter((c) => c.tag === 0x02)
          .map((c) => decodeUnsigned(c.value));
        const dotted = decodeOid(oid.value);
        const parameterId = integers[1] ?? null;
        return [
          {
            oid: dotted,
            name: describeProtocolOid(dotted),
            version: integers[0] ?? null,
            parameterId,
            parameterName:
              parameterId === null
                ? null
                : (STANDARD_DOMAIN_PARAMETERS[parameterId] ?? null),
          },
        ];
      });
  } catch {
    return null;
  }
}
