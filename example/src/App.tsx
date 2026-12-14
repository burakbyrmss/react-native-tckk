import { useEffect, useState } from 'react';
import {
  Button,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  experimental_runChipProbe,
  getDeviceCapabilities,
  isTckkError,
  type ChipProbeReport,
  type DeviceCapabilities,
} from 'react-native-tckk';

export default function App() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>react-native-tckk</Text>
        <Capabilities />
        <ChipProbe />
      </ScrollView>
    </SafeAreaView>
  );
}

function errorCode(e: unknown): string {
  return isTckkError(e) ? e.code : 'UNKNOWN';
}

function Capabilities() {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    getDeviceCapabilities()
      .then(setCapabilities)
      .catch((e: unknown) => setError(errorCode(e)));
  }, []);

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Device</Text>
      {error && <Text>Error: {error}</Text>}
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

/**
 * M1 feasibility spike (docs/spikes/0001-chip-probe.md). The report holds no personal
 * data: only status words, lengths and protocol identifiers.
 */
function ChipProbe() {
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<ChipProbeReport>();
  const [error, setError] = useState<string>();

  const run = async () => {
    setRunning(true);
    setError(undefined);
    setReport(undefined);
    try {
      setReport(await experimental_runChipProbe());
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setRunning(false);
    }
  };

  const json = report && JSON.stringify(report, null, 2);

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Chip probe (experimental)</Text>
      <Text style={styles.note}>
        Reads no personal data. Hold your card to the back of the phone after
        tapping the button.
      </Text>
      <Button
        title={running ? 'Waiting for card…' : 'Run chip probe'}
        onPress={run}
        disabled={running}
      />
      {error && <Text>Error: {error}</Text>}
      {json && (
        <>
          <Button
            title="Share report"
            onPress={() => Share.share({ message: json })}
          />
          <Text selectable style={styles.report}>
            {json}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 24 },
  title: { fontSize: 22, fontWeight: '600' },
  section: { gap: 8 },
  heading: { fontSize: 18, fontWeight: '600' },
  note: { color: '#555' },
  report: { fontFamily: 'monospace', fontSize: 11 },
});
