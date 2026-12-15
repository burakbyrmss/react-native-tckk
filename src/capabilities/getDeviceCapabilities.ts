import { TckkError } from '../core/errors';
import type { DeviceCapabilities } from './types';

/**
 * What this device can do: NFC hardware and whether it is switched on.
 * Throws `UNSUPPORTED_PLATFORM` outside Android and iOS.
 */
export async function getDeviceCapabilities(): Promise<DeviceCapabilities> {
  throw new TckkError(
    'UNSUPPORTED_PLATFORM',
    "'react-native-tckk' is only supported on Android and iOS."
  );
}
