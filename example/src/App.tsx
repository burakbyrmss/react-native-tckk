import { useEffect, useState } from 'react';
import {
  Button,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CardScan,
  SelfieCapture,
  clearCaptures,
  experimental_runChipProbe,
  getDeviceCapabilities,
  isTckkError,
  type CardScanResult,
  type SelfieResult,
  type ChipProbeReport,
  type DeviceCapabilities,
} from 'react-native-tckk';

export default function App() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>react-native-tckk</Text>
        <Capabilities />
        <CardScanDemo />
        <SelfieDemo />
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
 * Card Scan (M3). The result is shown on this screen only; "Share diagnostics" shares
 * which fields were read and the Consistency Flags, never the values themselves.
 */
function CardScanDemo() {
  const [scanning, setScanning] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [result, setResult] = useState<CardScanResult>();
  const [seconds, setSeconds] = useState<number>();
  const [error, setError] = useState<string>();

  const start = () => {
    setResult(undefined);
    setError(undefined);
    setStartedAt(Date.now());
    setScanning(true);
  };

  const card = result?.card;
  const diagnostics = card && {
    platform: Platform.OS,
    seconds,
    frontSideRead: Object.fromEntries(
      Object.entries(card.frontSide).map(([field, value]) => [
        field,
        typeof value === 'boolean' ? value : value !== null,
      ])
    ),
    consistencyFlags: card.consistencyFlags.map((flag) => flag.field),
    diacriticsUnreliable: card.diacriticsUnreliable,
  };

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Card Scan</Text>
      <Button title="Scan identity card" onPress={start} />
      {error && <Text>Error: {error}</Text>}
      {card && result && (
        <>
          <Text>Read in {seconds?.toFixed(1)} s</Text>
          <Text>
            {card.givenNames} {card.surname}
          </Text>
          <Text>ID Number: {card.idNumber}</Text>
          <Text>Document Number: {card.documentNumber}</Text>
          <Text>
            Born {card.birthDate} · Expires {card.expiryDate} · {card.sex}
          </Text>
          <Text>
            Consistency Flags:{' '}
            {card.consistencyFlags.map((f) => f.field).join(', ') || 'none'}
          </Text>
          <Text>
            Diacritics unreliable: {String(card.diacriticsUnreliable)}
          </Text>
          <View style={styles.images}>
            <Image
              source={{ uri: result.images.cardPortrait.uri }}
              style={styles.portrait}
            />
            <Image
              source={{ uri: result.images.frontSide.uri }}
              style={styles.cardImage}
            />
          </View>
          <Image
            source={{ uri: result.images.backSide.uri }}
            style={styles.cardImage}
          />
          <Button
            title="Share diagnostics (no personal data)"
            onPress={() =>
              Share.share({ message: JSON.stringify(diagnostics, null, 2) })
            }
          />
          <Button
            title="Clear result and images"
            onPress={() => {
              setResult(undefined);
              clearCaptures().catch((e: unknown) => setError(errorCode(e)));
            }}
          />
        </>
      )}
      <Modal
        visible={scanning}
        animationType="slide"
        onRequestClose={() => setScanning(false)}
      >
        <CardScan
          onComplete={(scan) => {
            setSeconds((Date.now() - startedAt) / 1000);
            setResult(scan);
            setScanning(false);
          }}
          onCancel={() => setScanning(false)}
          onError={(e) => {
            setError(e.code);
            setScanning(false);
          }}
        />
      </Modal>
    </View>
  );
}

/**
 * Selfie (M5). "Share diagnostics" shares the Quality Check numbers, never the photo.
 */
function SelfieDemo() {
  const [capturing, setCapturing] = useState(false);
  const [result, setResult] = useState<SelfieResult>();
  const [error, setError] = useState<string>();

  const diagnostics = result && {
    platform: Platform.OS,
    brightness: result.quality.brightness,
    sharpness: result.quality.sharpness,
    face: result.quality.face && {
      width: result.quality.face.box.width,
      yaw: result.quality.face.yaw,
      pitch: result.quality.face.pitch,
      roll: result.quality.face.roll,
      captureQuality: result.quality.face.captureQuality,
    },
  };

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Selfie</Text>
      <Button
        title="Take selfie"
        onPress={() => {
          setResult(undefined);
          setError(undefined);
          setCapturing(true);
        }}
      />
      {error && <Text>Error: {error}</Text>}
      {result && (
        <>
          <Image source={{ uri: result.image.uri }} style={styles.selfie} />
          <Text selectable style={styles.report}>
            {JSON.stringify(diagnostics, null, 2)}
          </Text>
          <Button
            title="Share diagnostics (no photo)"
            onPress={() =>
              Share.share({ message: JSON.stringify(diagnostics, null, 2) })
            }
          />
        </>
      )}
      <Modal
        visible={capturing}
        animationType="slide"
        onRequestClose={() => setCapturing(false)}
      >
        <SelfieCapture
          onComplete={(selfie) => {
            setResult(selfie);
            setCapturing(false);
          }}
          onCancel={() => setCapturing(false)}
          onError={(e) => {
            setError(e.code);
            setCapturing(false);
          }}
        />
      </Modal>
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
  images: { flexDirection: 'row', gap: 8 },
  portrait: { width: 90, height: 120, backgroundColor: '#ddd' },
  selfie: { width: 150, height: 200, backgroundColor: '#ddd' },
  cardImage: { flex: 1, aspectRatio: 85.6 / 53.98, backgroundColor: '#ddd' },
});
