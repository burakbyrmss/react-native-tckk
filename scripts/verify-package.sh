#!/usr/bin/env bash
# Checks the package as a consumer gets it from npm:
#   1. packs it (without rebuilding, so run `yarn prepare` first),
#   2. checks the tarball holds the build and native code and no tests or fixtures,
#   3. installs it into a new React Native app made from the official template,
#   4. type-checks and bundles code that uses the public API,
#   5. builds that app for Android, which runs Codegen and compiles the Kotlin.
#
# Usage: scripts/verify-package.sh [work-dir] [--skip-android]
#
# Set PACKAGE_SPEC to check a published version instead of the working tree, e.g.
#   PACKAGE_SPEC=react-native-tckk@beta scripts/verify-package.sh
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=${1:-$(mktemp -d)}
SKIP_ANDROID=${2:-}
RN_VERSION=$(cd "$ROOT" && node -p "require('./node_modules/react-native/package.json').version")
mkdir -p "$WORK"

echo "::group::Pack"
cd "$ROOT"
TARBALL="$WORK/$(npm pack ${PACKAGE_SPEC:+"$PACKAGE_SPEC"} --ignore-scripts --json --pack-destination "$WORK" | node -p "JSON.parse(require('fs').readFileSync(0, 'utf8'))[0].filename")"
CONTENTS=$(tar --force-local -tzf "$TARBALL" 2>/dev/null || tar -tzf "$TARBALL")
for required in package/lib/module/index.js package/lib/typescript/src/index.d.ts \
  package/android/build.gradle package/Tckk.podspec package/app.plugin.js \
  package/src/specs/NativeTckk.ts package/ios/TckkImpl.swift; do
  grep -qx "$required" <<<"$CONTENTS" || { echo "Missing from the tarball: $required"; exit 1; }
done
if grep -E "__tests__|__fixtures__|__mocks__|\.test\.|^package/(example|docs|coverage)/" <<<"$CONTENTS"; then
  echo "The tarball contains test, fixture or development files (listed above)."
  exit 1
fi
echo "$(wc -l <<<"$CONTENTS") files in $(basename "$TARBALL")"
echo "::endgroup::"

echo "::group::Create a React Native $RN_VERSION app and install the tarball"
cd "$WORK"
rm -rf ConsumerApp
npx --yes @react-native-community/cli@latest init ConsumerApp \
  --version "$RN_VERSION" --pm npm --skip-git-init --install-pods false
cd ConsumerApp
npm install --no-audit --no-fund "${PACKAGE_SPEC:-$TARBALL}"
echo "::endgroup::"

echo "::group::Type-check and bundle code that uses the public API"
cat > App.tsx <<'TSX'
import { useState } from 'react';
import { Button, SafeAreaView, Text } from 'react-native';
import {
  CardScan,
  DEFAULT_SELFIE_THRESHOLDS,
  SelfieCapture,
  clearCaptures,
  getDeviceCapabilities,
  isTckkError,
  parseMrz,
  validateIdNumber,
  type CardScanResult,
  type SelfieResult,
} from 'react-native-tckk';

export default function App() {
  const [screen, setScreen] = useState<'home' | 'scan' | 'selfie'>('home');
  const [summary, setSummary] = useState('');

  const onScan = ({ card }: CardScanResult) => {
    setSummary(`flags: ${card.consistencyFlags.length}`);
    setScreen('home');
  };
  const onSelfie = ({ quality }: SelfieResult) => {
    setSummary(`selfie passed: ${quality.passed}`);
    setScreen('home');
  };

  if (screen === 'scan') {
    return <CardScan onComplete={onScan} onCancel={() => setScreen('home')} />;
  }
  if (screen === 'selfie') {
    return (
      <SelfieCapture
        onComplete={onSelfie}
        onCancel={() => setScreen('home')}
        thresholds={{ maxHeadAngle: DEFAULT_SELFIE_THRESHOLDS.maxHeadAngle }}
        locale="en"
      />
    );
  }
  return (
    <SafeAreaView>
      <Text>{summary}</Text>
      <Text>{String(validateIdNumber('10000000146'))}</Text>
      <Button title="Scan" onPress={() => setScreen('scan')} />
      <Button title="Selfie" onPress={() => setScreen('selfie')} />
      <Button
        title="Check"
        onPress={() => {
          getDeviceCapabilities()
            .then((c) => setSummary(`NFC: ${c.nfcSupported}`))
            .catch((e: unknown) => isTckkError(e) && setSummary(e.code));
          clearCaptures().catch(() => undefined);
          try {
            parseMrz(['', '', '']);
          } catch (e) {
            setSummary(isTckkError(e) ? e.code : 'unknown');
          }
        }}
      />
    </SafeAreaView>
  );
}
TSX
npx tsc --noEmit
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output "$WORK/consumer.android.js"
grep -q "TckkCameraView" "$WORK/consumer.android.js" \
  || { echo "The bundle does not contain the SDK"; exit 1; }
echo "::endgroup::"

if [[ "$SKIP_ANDROID" != "--skip-android" ]]; then
  echo "::group::Build the app for Android"
  cd android
  ./gradlew assembleDebug -PreactNativeArchitectures=x86_64 --no-daemon
  echo "::endgroup::"
fi

echo "${PACKAGE_SPEC:-The packed package} works in a new React Native $RN_VERSION app."
