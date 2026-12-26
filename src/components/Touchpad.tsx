import { useMemo } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme';
import type { RemoteKey } from '../remote/types';

type Props = { onKey: (key: RemoteKey) => void };

/** Distance a finger must travel before it counts as one arrow press. */
const STEP_PX = 40;
const TAP_SLOP_PX = 8;

/**
 * Pass a stable `onKey` (useCallback): a new one mid-swipe restarts the gesture.
 * Swipe to move, tap to select. Each STEP_PX of travel sends one arrow
 * press, so a long swipe scrolls further along a row.
 */
export function Touchpad({ onKey }: Props) {
  const pan = useMemo(() => {
    const gesture = { x: 0, y: 0, moved: false };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Object.assign(gesture, { x: 0, y: 0, moved: false });
      },
      onPanResponderMove: (_e, g) => {
        const dx = g.dx - gesture.x;
        const dy = g.dy - gesture.y;
        if (Math.abs(g.dx) > TAP_SLOP_PX || Math.abs(g.dy) > TAP_SLOP_PX) gesture.moved = true;

        if (Math.abs(dx) >= STEP_PX && Math.abs(dx) > Math.abs(dy)) {
          onKey(dx > 0 ? 'RIGHT' : 'LEFT');
          Haptics.selectionAsync();
          Object.assign(gesture, { x: g.dx, y: g.dy });
        } else if (Math.abs(dy) >= STEP_PX) {
          onKey(dy > 0 ? 'DOWN' : 'UP');
          Haptics.selectionAsync();
          Object.assign(gesture, { x: g.dx, y: g.dy });
        }
      },
      onPanResponderRelease: () => {
        if (!gesture.moved) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onKey('OK');
        }
      },
    });
  }, [onKey]);

  return (
    <View style={styles.pad} {...pan.panHandlers}>
      <Text style={styles.hint}>Swipe to move · Tap to select</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    width: '100%',
    height: 260,
    borderRadius: 28,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 16,
  },
  hint: { color: colors.textMuted, fontSize: 13 },
});
