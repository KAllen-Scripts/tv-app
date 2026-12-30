import { useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { findLink } from './links';

/** Takes the shared link, so that it isn't handled twice. */
function takeSharedLink(): string | null {
  if (Platform.OS !== 'android') return null;
  try {
    const shared = getSharedPayloads();
    if (shared.length === 0) return null;
    clearSharedPayloads();
    return shared.map((s) => findLink(s.value)).find((link) => link !== null) ?? null;
  } catch {
    return null; // Not available in this build.
  }
}

/** The latest link shared from another app, such as a browser. */
export function useSharedLink() {
  const [link, setLink] = useState<string | null>(takeSharedLink);

  useEffect(() => {
    const check = () => {
      const next = takeSharedLink();
      if (next) setLink(next);
    };
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    // expo-sharing also announces a share this way if the app is already open.
    const opened = Linking.addEventListener('url', check);
    return () => {
      active.remove();
      opened.remove();
    };
  }, []);

  return { link, clear: () => setLink(null) };
}
