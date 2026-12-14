import type { ChipSessionInfo } from './probe/types';
import type { ApduTransport } from './transport';

export type ChipSession = {
  platform: string;
  info: ChipSessionInfo;
  transport: ApduTransport;
  /** Ends the NFC session; a message is shown to the user as a failure on iOS. */
  close(errorMessage: string | null): Promise<void>;
};
