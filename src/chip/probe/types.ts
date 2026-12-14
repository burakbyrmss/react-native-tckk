import type { TckkErrorCode } from '../../core/errors';

/**
 * Everything the chip probe reports. By design it holds only status words, lengths,
 * application identifiers and protocol identifiers: never data read from personal files
 * (docs/adr/0004). Safe to share for analysis.
 */
export type ChipProbeReport = {
  probeVersion: 1;
  platform: string;
  session: ChipSessionInfo;
  steps: ChipProbeStep[];
  findings: ChipProbeFindings;
  /** Set when the probe stopped early, e.g. because the card was moved away. */
  aborted: TckkErrorCode | null;
};

/** How the operating system connected to the Chip. */
export type ChipSessionInfo = {
  /** How the OS exposed the card, e.g. `IsoDep`, `iso7816` or `miFare`. */
  interface: string;
  /** Historical bytes (ISO 14443-4 ATS) or higher-layer response: identify the chip product. */
  historicalBytes: string | null;
  maxTransceiveLength: number | null;
  extendedLengthSupported: boolean | null;
  /** iOS only: the AID from select-identifiers the card answered. */
  initialSelectedAid: string | null;
};

/** One command the chip probe sent, and how the chip answered. */
export type ChipProbeStep = {
  name: string;
  /** The command sent, in hex. Commands carry no personal data. */
  command: string;
  sw: string;
  meaning: string;
  /** Length of the response data. The data itself is never recorded. */
  responseLength: number;
};

/** What the chip probe learned about the Chip's file structure and security protocols. */
export type ChipProbeFindings = {
  masterFileSelectable: boolean;
  /** Applications listed in EF.DIR, or null if EF.DIR could not be read. */
  efDirApplications: { aid: string; label: string | null }[] | null;
  /** SecurityInfos in EF.CardAccess, or null if it could not be read. */
  cardAccess: ChipSecurityInfo[] | null;
  efAtrInfoLength: number | null;
  applications: {
    aid: string;
    name: string;
    selectable: boolean;
    sw: string;
  }[];
  /** Present only when the ICAO LDS1 application was selectable. */
  icao: {
    efComSelectSw: string;
    /** Status of reading EF.COM before any authentication; 9000 would mean no access control. */
    efComReadSw: string | null;
    getChallengeSw: string;
    challengeLength: number;
  } | null;
};

/** A SecurityInfo entry from EF.CardAccess: a protocol the Chip supports. */
export type ChipSecurityInfo = {
  oid: string;
  name: string | null;
  version: number | null;
  parameterId: number | null;
  parameterName: string | null;
};
