import { Platform } from 'react-native';
import { fromNativeError } from '../core/errors';
import NativeTckkChip from '../specs/NativeTckkChip';
import { fromHex, toHex } from './bytes';
import type { ChipSession } from './nativeChipSession.types';

export async function openChipSession(
  alertMessage: string
): Promise<ChipSession> {
  let info;
  try {
    info = await NativeTckkChip.beginSession(alertMessage);
  } catch (error) {
    throw fromNativeError(error, 'Could not start an NFC session.');
  }

  return {
    platform: Platform.OS,
    info,
    transport: {
      async transceive(command) {
        try {
          return fromHex(await NativeTckkChip.transceive(toHex(command)));
        } catch (error) {
          throw fromNativeError(error, 'Communication with the card failed.');
        }
      },
    },
    async close(errorMessage) {
      try {
        await NativeTckkChip.endSession(errorMessage);
      } catch {
        // Closing is best effort: the session may already be gone.
      }
    },
  };
}
