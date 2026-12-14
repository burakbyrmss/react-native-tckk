import { TckkError } from '../core/errors';
import type { ChipSession } from './nativeChipSession.types';

export async function openChipSession(
  _alertMessage: string
): Promise<ChipSession> {
  throw new TckkError(
    'UNSUPPORTED_PLATFORM',
    'Reading the Chip is only supported on Android and iOS.'
  );
}
