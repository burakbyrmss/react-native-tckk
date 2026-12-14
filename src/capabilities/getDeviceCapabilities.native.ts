import { TckkError } from '../core/errors';
import NativeTckk from '../specs/NativeTckk';
import type { DeviceCapabilities } from './types';

export async function getDeviceCapabilities(): Promise<DeviceCapabilities> {
  try {
    const native = await NativeTckk.getDeviceCapabilities();
    return {
      nfcSupported: native.nfcSupported,
      nfcEnabled: native.nfcEnabled,
      cameraAvailable: native.cameraAvailable,
    };
  } catch (cause) {
    throw new TckkError(
      'NATIVE_FAILURE',
      'Could not query device capabilities.',
      { cause }
    );
  }
}
