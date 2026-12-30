import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PageScanner } from '../../modules/page-scanner';
import type { CastItem, ConnectionStatus, TvConnection } from '../remote/types';
import { colors, spacing } from '../theme';
import { findLink, hostOf, isVideoLink, sameVideo, videoItem, videoLabel, youtubeId } from './links';

type Props = {
  /** A link shared from another app, opened straight away. */
  initialLink: string | null;
  tv: TvConnection;
  status: ConnectionStatus;
  onClose: () => void;
};

const MAX_VIDEOS = 30;

/** Opens a page, lists the videos it loads and sends one to the TV. */
export function CastScreen({ initialLink, tv, status, onClose }: Props) {
  const [text, setText] = useState(initialLink ?? '');
  const [link, setLink] = useState(initialLink);
  /** Where the page view is now, which changes when tapping links in it. */
  const [page, setPage] = useState(initialLink);
  const [videos, setVideos] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const youtube = page ? youtubeId(page) : null;
  const direct = link !== null && isVideoLink(link);
  const scanning = link !== null && !direct && !youtubeId(link);

  const open = () => {
    const next = findLink(text);
    if (!next) {
      setMessage("That doesn't look like a link");
      return;
    }
    setMessage(null);
    setText(next);
    setVideos([]);
    setLink(next);
    setPage(next);
  };

  const cast = async (item: CastItem) => {
    setSending(true);
    setMessage('Sending to TV…');
    try {
      await tv.cast(item);
      setMessage('Sent to TV');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not send to TV');
    } finally {
      setSending(false);
    }
  };

  const connected = status === 'connected';
  const notice = message ?? (connected ? null : 'Not connected to the TV');
  const listed = direct && link ? [link] : videos;

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe}>
          <View style={styles.header}>
            <Text style={styles.title}>Cast to TV</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={28} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.linkRow}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              onSubmitEditing={open}
              placeholder="Paste a link"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Link to a page or video"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              selectTextOnFocus
            />
            <ActionButton label="Open" onPress={open} disabled={text.trim() === ''} />
          </View>

          {notice && (
            <Text style={styles.message} accessibilityLiveRegion="polite">
              {notice}
            </Text>
          )}

          {scanning && PageScanner && link && (
            <PageScanner
              style={styles.page}
              url={link}
              onPageStart={({ nativeEvent }) => {
                setPage(nativeEvent.url);
                setVideos([]);
              }}
              onMedia={({ nativeEvent }) =>
                setVideos((now) =>
                  now.length >= MAX_VIDEOS || now.some((v) => sameVideo(v, nativeEvent.url))
                    ? now
                    : [...now, nativeEvent.url]
                )
              }
              onPageError={({ nativeEvent }) => setMessage(`Page didn't load: ${nativeEvent.message}`)}
            />
          )}

          {link === null ? (
            <Text style={styles.hint}>
              Paste a link above, or tap Share in your browser and choose TV App.
            </Text>
          ) : (
            <FlatList
              style={styles.fill}
              contentContainerStyle={styles.resultsContent}
              data={listed}
              keyExtractor={(url) => url}
              ListHeaderComponent={
                youtube ? (
                  <Row
                    title="YouTube video"
                    detail="Plays in the TV's YouTube app"
                    disabled={!connected || sending}
                    onPress={() => cast({ kind: 'youtube', id: youtube })}
                  />
                ) : undefined
              }
              ListEmptyComponent={
                scanning ? (
                  <Text style={styles.hint}>
                    {PageScanner
                      ? 'No videos found yet. Try pressing play on the page.'
                      : "Finding videos on a page isn't available in this version of the app."}
                  </Text>
                ) : undefined
              }
              renderItem={({ item }) => (
                <Row
                  title={videoLabel(item)}
                  detail={hostOf(item)}
                  disabled={!connected || sending}
                  onPress={() => cast(videoItem(item))}
                />
              )}
              ListFooterComponent={
                scanning && page ? (
                  <Row
                    title="Open this page on the TV"
                    detail="Uses the TV's own browser"
                    disabled={!connected || sending}
                    onPress={() => cast({ kind: 'page', url: page })}
                  />
                ) : undefined
              }
            />
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

type RowProps = { title: string; detail: string; disabled: boolean; onPress: () => void };

function Row({ title, detail, disabled, onPress }: RowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.fill}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.rowDetail} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <ActionButton label="Cast" hint={title} onPress={onPress} disabled={disabled} />
    </View>
  );
}

type ActionProps = { label: string; hint?: string; disabled: boolean; onPress: () => void };

function ActionButton({ label, hint, disabled, onPress }: ActionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label} ${hint}` : label}
      style={({ pressed }) => [
        styles.action,
        pressed && { backgroundColor: colors.accentPressed },
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },

  linkRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  message: { color: colors.warning, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  hint: { color: colors.textMuted, padding: spacing.md, textAlign: 'center' },

  page: { flex: 1, marginTop: spacing.md },
  resultsContent: { padding: spacing.md, gap: spacing.sm },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  rowTitle: { color: colors.text, fontWeight: '600' },
  rowDetail: { color: colors.textMuted, fontSize: 13 },

  action: {
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  actionText: { color: '#fff', fontWeight: '700' },
  disabled: { opacity: 0.4 },
});
