import { TurboModuleRegistry, type TurboModule } from 'react-native';

export type NativeChipSessionInfo = {
  interface: string;
  historicalBytes: string | null;
  maxTransceiveLength: number | null;
  extendedLengthSupported: boolean | null;
  initialSelectedAid: string | null;
};

/**
 * APDU transport to the Chip (docs/adr/0001). Native code opens the NFC session and
 * moves bytes; every protocol decision is made in TypeScript.
 */
export interface Spec extends TurboModule {
  /** Starts reader mode and resolves when a card is connected. */
  beginSession(alertMessage: string): Promise<NativeChipSessionInfo>;
  /** Sends a hex command APDU; resolves with the hex response including SW1SW2. */
  transceive(commandHex: string): Promise<string>;
  /** Closes the session. On iOS a non-null message is shown as a failure. */
  endSession(errorMessage: string | null): Promise<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('TckkChip');
