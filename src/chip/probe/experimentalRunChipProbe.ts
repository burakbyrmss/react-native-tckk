import { openChipSession } from '../nativeChipSession';
import { runChipProbe } from './runChipProbe';
import type { ChipProbeReport } from './types';

/** Options for `experimental_runChipProbe`. */
export type ChipProbeOptions = {
  /** iOS NFC sheet text. */
  alertMessage?: string;
};

/**
 * EXPERIMENTAL, for the M1 feasibility spike only (docs/adr/0004).
 * Asks the user to hold an Identity Card to the phone and records which applications and
 * security protocols its Chip exposes. Reads no personal data; the report is safe to share.
 */
export async function experimental_runChipProbe(
  options: ChipProbeOptions = {}
): Promise<ChipProbeReport> {
  const session = await openChipSession(
    options.alertMessage ?? 'Hold your identity card against the phone.'
  );
  const result = await runChipProbe(session.transport);
  await session.close(result.aborted ? 'The card was not fully read.' : null);
  return {
    probeVersion: 1,
    platform: session.platform,
    session: session.info,
    ...result,
  };
}
