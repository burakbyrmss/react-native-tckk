import { TurboModuleRegistry, type TurboModule } from 'react-native';

export type NativeDeviceCapabilities = {
  nfcSupported: boolean;
  nfcEnabled: boolean;
  cameraAvailable: boolean;
};

export interface Spec extends TurboModule {
  getDeviceCapabilities(): Promise<NativeDeviceCapabilities>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Tckk');
