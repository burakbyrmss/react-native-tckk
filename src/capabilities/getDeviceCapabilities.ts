import { TckkError } from '../core/errors';
import type { DeviceCapabilities } from './types';

export async function getDeviceCapabilities(): Promise<DeviceCapabilities> {
  throw new TckkError(
    'UNSUPPORTED_PLATFORM',
    "'react-native-tckk' is only supported on Android and iOS."
  );
}
