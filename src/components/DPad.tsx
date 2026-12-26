import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RemoteButton } from './RemoteButton';
import { colors } from '../theme';
import type { RemoteKey } from '../remote/types';

const SIZE = 260;
const OK_SIZE = 96;

type Props = { onKey: (key: RemoteKey) => void };

/** Classic arrow-ring plus OK, sized for a thumb. */
export function DPad({ onKey }: Props) {
  return (
    <View style={styles.ring}>
      <RemoteButton repeat accessibilityLabel="Up" onPress={() => onKey('UP')} style={[styles.arrow, styles.up]}>
        <Ionicons name="chevron-up" size={32} color={colors.text} />
      </RemoteButton>
      <RemoteButton repeat accessibilityLabel="Down" onPress={() => onKey('DOWN')} style={[styles.arrow, styles.down]}>
        <Ionicons name="chevron-down" size={32} color={colors.text} />
      </RemoteButton>
      <RemoteButton repeat accessibilityLabel="Left" onPress={() => onKey('LEFT')} style={[styles.arrow, styles.left]}>
        <Ionicons name="chevron-back" size={32} color={colors.text} />
      </RemoteButton>
      <RemoteButton repeat accessibilityLabel="Right" onPress={() => onKey('RIGHT')} style={[styles.arrow, styles.right]}>
        <Ionicons name="chevron-forward" size={32} color={colors.text} />
      </RemoteButton>

      <RemoteButton
        accessibilityLabel="OK"
        onPress={() => onKey('OK')}
        style={styles.ok}
        pressedColor={colors.accentPressed}
      >
        <Text style={styles.okText}>OK</Text>
      </RemoteButton>
    </View>
  );
}

const ARROW = 80;
const EDGE = 6;

const styles = StyleSheet.create({
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    position: 'absolute',
    width: ARROW,
    height: ARROW,
    borderRadius: ARROW / 2,
    backgroundColor: 'transparent',
  },
  up: { top: EDGE, left: (SIZE - ARROW) / 2 },
  down: { bottom: EDGE, left: (SIZE - ARROW) / 2 },
  left: { left: EDGE, top: (SIZE - ARROW) / 2 },
  right: { right: EDGE, top: (SIZE - ARROW) / 2 },
  ok: {
    width: OK_SIZE,
    height: OK_SIZE,
    borderRadius: OK_SIZE / 2,
    backgroundColor: colors.accent,
  },
  okText: { color: '#fff', fontSize: 20, fontWeight: '700', letterSpacing: 1 },
});
