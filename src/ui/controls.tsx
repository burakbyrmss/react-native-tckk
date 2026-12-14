import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { CaptureTheme } from './theme';

export function themedText(theme: CaptureTheme): StyleProp<TextStyle> {
  return [
    { color: theme.textColor },
    theme.fontFamily ? { fontFamily: theme.fontFamily } : null,
  ];
}

export function ScreenButton({
  label,
  onPress,
  theme,
  checked,
}: {
  label: string;
  onPress: () => void;
  theme: CaptureTheme;
  /** Makes the button a switch. */
  checked?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={checked === undefined ? 'button' : 'switch'}
      accessibilityState={checked === undefined ? undefined : { checked }}
      onPress={onPress}
      style={[styles.button, { backgroundColor: theme.buttonColor }]}
    >
      <Text
        style={[
          styles.buttonText,
          { color: theme.buttonTextColor },
          theme.fontFamily ? { fontFamily: theme.fontFamily } : null,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Shown instead of the camera when the permission is refused. */
export function PermissionPrompt({
  title,
  body,
  cancelLabel,
  settingsLabel,
  onCancel,
  theme,
  style,
}: {
  title: string;
  body: string;
  cancelLabel: string;
  settingsLabel: string;
  onCancel: () => void;
  theme: CaptureTheme;
  style?: StyleProp<ViewStyle>;
}) {
  const text = themedText(theme);
  return (
    <View style={[styles.root, style]}>
      <Text style={[styles.title, text]}>{title}</Text>
      <Text style={[styles.body, text]}>{body}</Text>
      <View style={styles.row}>
        <ScreenButton label={cancelLabel} onPress={onCancel} theme={theme} />
        <ScreenButton
          label={settingsLabel}
          onPress={() => Linking.openSettings()}
          theme={theme}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  row: { flexDirection: 'row', gap: 12, marginTop: 24 },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
  body: { fontSize: 16, textAlign: 'center', marginTop: 8 },
  button: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  buttonText: { fontSize: 15, fontWeight: '600' },
});
