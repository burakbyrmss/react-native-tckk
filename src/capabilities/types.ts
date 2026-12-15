/** The result of `getDeviceCapabilities()`. */
export type DeviceCapabilities = {
  /** The device has NFC hardware that can read an Identity Card's Chip. */
  nfcSupported: boolean;
  /** NFC is switched on. Always equal to `nfcSupported` on iOS, which has no user toggle. */
  nfcEnabled: boolean;
  /** The device has at least one camera. */
  cameraAvailable: boolean;
};
