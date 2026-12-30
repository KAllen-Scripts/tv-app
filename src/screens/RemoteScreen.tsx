import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { DPad } from '../components/DPad';
import { Touchpad } from '../components/Touchpad';
import { Rocker } from '../components/Rocker';
import { RemoteButton } from '../components/RemoteButton';
import { CastScreen } from '../cast/CastScreen';
import { useSharedLink } from '../cast/useSharedLink';
import { useTv } from '../remote/useTv';
import type { ConnectionStatus, RemoteKey } from '../remote/types';
import { UpdateBanner } from '../update/UpdateBanner';
import { colors, spacing } from '../theme';

type NavMode = 'buttons' | 'touchpad';
type IconName = keyof typeof Ionicons.glyphMap;

export function RemoteScreen() {
  const [lastKey, setLastKey] = useState<RemoteKey | null>(null);
  const [mode, setMode] = useState<NavMode>('buttons');
  const [castOpen, setCastOpen] = useState(false);
  const shared = useSharedLink();
  const { tv, status, error } = useTv();

  const send = useCallback((key: RemoteKey) => {
    if (tv.sendKey(key)) setLastKey(key);
  }, [tv]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <UpdateBanner />

        {/* Header: which TV, connection state, power */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.tvName}>LG TV</Text>
            <Pressable
              style={styles.statusRow}
              disabled={status !== 'disconnected'}
              onPress={() => tv.connect()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Connection status, tap to reconnect"
            >
              <View style={[styles.dot, { backgroundColor: statusColor(status) }]} />
              <Text style={styles.statusText}>
                {error ?? statusLabel(status)}
                {status === 'connected' && !error && lastKey ? `  ·  sent ${lastKey}` : ''}
              </Text>
            </Pressable>
          </View>
          <RemoteButton
            accessibilityLabel="Cast a video"
            onPress={() => setCastOpen(true)}
            style={styles.cast}
          >
            <Ionicons name="tv-outline" size={24} color={colors.text} />
          </RemoteButton>
          <RemoteButton
            accessibilityLabel="Power"
            onPress={() => send('POWER')}
            style={styles.power}
            pressedColor="#C9444A"
          >
            <Ionicons name="power" size={26} color="#fff" />
          </RemoteButton>
        </View>

        {/* Buttons / touchpad toggle */}
        <View style={styles.segment}>
          {(['buttons', 'touchpad'] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[styles.segmentItem, mode === m && styles.segmentActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }}
            >
              <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>
                {m === 'buttons' ? 'Buttons' : 'Touchpad'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Navigation area */}
        <View style={styles.navArea}>
          {mode === 'buttons' ? <DPad onKey={send} /> : <Touchpad onKey={send} />}
        </View>

        {/* Back / Home / Menu */}
        <View style={styles.row}>
          <RoundKey icon="arrow-back" label="Back" onPress={() => send('BACK')} />
          <RoundKey icon="home" label="Home" onPress={() => send('HOME')} />
          <RoundKey icon="settings-outline" label="Menu" onPress={() => send('MENU')} />
        </View>

        {/* Volume rocker · centre keys · channel rocker */}
        <View style={styles.rockerRow}>
          <Rocker
            label="VOL"
            upLabel="Volume up"
            downLabel="Volume down"
            onUp={() => send('VOLUME_UP')}
            onDown={() => send('VOLUME_DOWN')}
          />
          <View style={styles.centerKeys}>
            <RoundKey icon="volume-mute" label="Mute" onPress={() => send('MUTE')} />
            <RoundKey icon="tv-outline" label="Input" onPress={() => send('INPUT')} />
          </View>
          <Rocker
            label="CH"
            upLabel="Channel up"
            downLabel="Channel down"
            onUp={() => send('CHANNEL_UP')}
            onDown={() => send('CHANNEL_DOWN')}
          />
        </View>

        {/* Playback */}
        <View style={styles.mediaBar}>
          <MediaKey icon="play-back" label="Rewind" onPress={() => send('REWIND')} />
          <MediaKey icon="play" label="Play or pause" onPress={() => send('PLAY_PAUSE')} big />
          <MediaKey icon="play-forward" label="Fast forward" onPress={() => send('FAST_FORWARD')} />
        </View>
      </ScrollView>

      {(castOpen || shared.link !== null) && (
        <CastScreen
          // A new share starts over.
          key={shared.link}
          initialLink={shared.link}
          tv={tv}
          status={status}
          onClose={() => {
            setCastOpen(false);
            shared.clear();
          }}
        />
      )}
    </SafeAreaView>
  );
}

function RoundKey({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <View style={styles.roundKeyWrap}>
      <RemoteButton accessibilityLabel={label} onPress={onPress} style={styles.roundKey}>
        <Ionicons name={icon} size={24} color={colors.text} />
      </RemoteButton>
      <Text style={styles.keyCaption}>{label}</Text>
    </View>
  );
}

function MediaKey({
  icon,
  label,
  onPress,
  big = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  big?: boolean;
}) {
  return (
    <RemoteButton
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.mediaKey, big && styles.mediaKeyBig]}
    >
      <Ionicons name={icon} size={big ? 30 : 24} color={colors.text} />
    </RemoteButton>
  );
}

function statusLabel(s: ConnectionStatus) {
  switch (s) {
    case 'connected':
      return 'Connected';
    case 'connecting':
      return 'Connecting…';
    case 'pairing':
      return 'Accept the prompt on your TV';
    case 'disconnected':
      return 'TV off or unreachable · tap to retry';
  }
}

function statusColor(s: ConnectionStatus) {
  return s === 'connected' ? colors.connected : s === 'disconnected' ? colors.textMuted : colors.warning;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, alignItems: 'center' },

  header: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  tvName: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
  statusText: { color: colors.textMuted, fontSize: 13, flexShrink: 1 },
  cast: { width: 56, height: 56, borderRadius: 28, marginRight: spacing.sm },
  power: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.power },

  segment: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
  },
  segmentItem: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.surfacePressed },
  segmentText: { color: colors.textMuted, fontWeight: '600' },
  segmentTextActive: { color: colors.text },

  navArea: { width: '100%', height: 260, alignItems: 'center', justifyContent: 'center' },

  row: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
  roundKeyWrap: { alignItems: 'center', gap: 6 },
  roundKey: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: colors.border,
  },
  keyCaption: { color: colors.textMuted, fontSize: 12 },

  rockerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: spacing.md,
  },
  centerKeys: { gap: spacing.md, alignItems: 'center' },

  mediaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: spacing.sm,
  },
  mediaKey: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'transparent' },
  mediaKeyBig: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.surfacePressed },
});
