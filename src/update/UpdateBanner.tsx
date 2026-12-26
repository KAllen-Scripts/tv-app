import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text } from 'react-native';
import { checkForUpdate, installUpdate, type Update } from './updater';
import { colors, spacing } from '../theme';

const CHECK_EVERY_MS = 60 * 60 * 1000;

/** Shows nothing until GitHub has a newer build than the one installed. */
export function UpdateBanner() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [state, setState] = useState<'idle' | 'downloading' | 'failed'>('idle');

  useEffect(() => {
    let lastCheck = 0;
    const check = () => {
      if (Date.now() - lastCheck < CHECK_EVERY_MS) return;
      lastCheck = Date.now();
      // Being offline shouldn't get in the way of the remote.
      checkForUpdate().then(setUpdate, () => {
        lastCheck = 0;
      });
    };
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, []);

  if (!update) return null;

  const install = async () => {
    setState('downloading');
    try {
      await installUpdate(update);
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <Pressable
      style={styles.banner}
      onPress={install}
      disabled={state === 'downloading'}
      accessibilityRole="button"
    >
      <Text style={styles.text}>
        {state === 'downloading'
          ? 'Downloading update…'
          : state === 'failed'
            ? 'Update failed · tap to try again'
            : `Update available (build ${update.build}) · tap to install`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.accentPressed,
    alignItems: 'center',
  },
  text: { color: '#fff', fontWeight: '600' },
});
