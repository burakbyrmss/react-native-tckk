import { TckkError } from '../../core/errors';
import { getDeviceCapabilities as getOnNative } from '../getDeviceCapabilities.native';
import { getDeviceCapabilities as getOnOtherPlatforms } from '../getDeviceCapabilities';

const mockNativeGetDeviceCapabilities = jest.fn();

jest.mock('../../specs/NativeTckk', () => ({
  __esModule: true,
  default: {
    getDeviceCapabilities: () => mockNativeGetDeviceCapabilities(),
  },
}));

describe('getDeviceCapabilities (native)', () => {
  it('returns exactly the capability fields from the native module', async () => {
    mockNativeGetDeviceCapabilities.mockResolvedValue({
      nfcSupported: true,
      nfcEnabled: false,
      cameraAvailable: true,
      unexpected: 'dropped',
    });

    await expect(getOnNative()).resolves.toEqual({
      nfcSupported: true,
      nfcEnabled: false,
      cameraAvailable: true,
    });
  });

  it('wraps native failures in a TckkError', async () => {
    mockNativeGetDeviceCapabilities.mockRejectedValue(new Error('boom'));

    const error = await getOnNative().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TckkError);
    expect((error as TckkError).code).toBe('NATIVE_FAILURE');
  });
});

describe('getDeviceCapabilities (other platforms)', () => {
  it('rejects with UNSUPPORTED_PLATFORM', async () => {
    const error = await getOnOtherPlatforms().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TckkError);
    expect((error as TckkError).code).toBe('UNSUPPORTED_PLATFORM');
  });
});
