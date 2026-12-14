import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  getDeviceCapabilities,
  isTckkError,
  type DeviceCapabilities,
} from 'react-native-tckk';

export default function App() {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>();
  const [errorCode, setErrorCode] = useState<string>();

  useEffect(() => {
    getDeviceCapabilities()
      .then(setCapabilities)
      .catch((e: unknown) => setErrorCode(isTckkError(e) ? e.code : 'UNKNOWN'));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>react-native-tckk</Text>
      {errorCode && <Text>Error: {errorCode}</Text>}
      {capabilities && (
        <>
          <Text>NFC supported: {String(capabilities.nfcSupported)}</Text>
          <Text>NFC enabled: {String(capabilities.nfcEnabled)}</Text>
          <Text>Camera available: {String(capabilities.cameraAvailable)}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
});
