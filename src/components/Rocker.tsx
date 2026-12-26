import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RemoteButton } from './RemoteButton';
import { colors } from '../theme';

type Props = {
  label: string;
  onUp: () => void;
  onDown: () => void;
  upLabel: string;
  downLabel: string;
};

/** Tall pill with + / − ends, like a volume or channel rocker. Hold to repeat. */
export function Rocker({ label, onUp, onDown, upLabel, downLabel }: Props) {
  return (
    <View style={styles.pill}>
      <RemoteButton repeat accessibilityLabel={upLabel} onPress={onUp} style={[styles.half, styles.top]}>
        <Ionicons name="add" size={28} color={colors.text} />
      </RemoteButton>
      <Text style={styles.label}>{label}</Text>
      <RemoteButton repeat accessibilityLabel={downLabel} onPress={onDown} style={[styles.half, styles.bottom]}>
        <Ionicons name="remove" size={28} color={colors.text} />
      </RemoteButton>
    </View>
  );
}

const WIDTH = 72;

const styles = StyleSheet.create({
  pill: {
    width: WIDTH,
    height: 168,
    borderRadius: WIDTH / 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  half: { width: '100%', flex: 1, backgroundColor: 'transparent' },
  top: { borderTopLeftRadius: WIDTH / 2, borderTopRightRadius: WIDTH / 2 },
  bottom: { borderBottomLeftRadius: WIDTH / 2, borderBottomRightRadius: WIDTH / 2 },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
});
