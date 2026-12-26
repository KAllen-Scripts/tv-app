import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme';

type Props = {
  onPress: () => void;
  children: ReactNode;
  /** Keep firing while held down (volume, channel, arrows). */
  repeat?: boolean;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  pressedColor?: string;
};

const REPEAT_DELAY_MS = 400;
const REPEAT_INTERVAL_MS = 120;

export function RemoteButton({
  onPress,
  children,
  repeat = false,
  accessibilityLabel,
  style,
  pressedColor = colors.surfacePressed,
}: Props) {
  const delayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopRepeat = () => {
    if (delayTimer.current) clearTimeout(delayTimer.current);
    if (repeatTimer.current) clearInterval(repeatTimer.current);
    delayTimer.current = null;
    repeatTimer.current = null;
  };

  useEffect(() => stopRepeat, []);

  const fire = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => {
        fire();
        if (repeat) {
          delayTimer.current = setTimeout(() => {
            repeatTimer.current = setInterval(fire, REPEAT_INTERVAL_MS);
          }, REPEAT_DELAY_MS);
        }
      }}
      onPressOut={stopRepeat}
      style={({ pressed }) => [
        styles.base,
        style,
        pressed && { backgroundColor: pressedColor },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
