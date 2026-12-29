import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { hideControls, setControlsSession, showControls } from './backgroundControls';
import { createLgConnection } from './lgConnection';
import { locateTv, pairingKey } from './tvStore';
import type { ConnectionStatus } from './types';

/**
 * Holds the TV connection open while the app is on screen. In the background,
 * the notification controls take over.
 */
export function useTv() {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [tv] = useState(() =>
    createLgConnection({
      locate: locateTv,
      keyStore: pairingKey,
      onStatus: (next) => {
        setStatus(next);
        if (next !== 'connected') setControlsSession(null);
        if (next !== 'disconnected') setError(null);
      },
      onError: setError,
      onReady: setControlsSession,
    })
  );

  useEffect(() => {
    let inBackground = false;
    hideControls();
    tv.connect();
    // Phones kill sockets in the background, so reopen on return.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        inBackground = true;
        // Before disconnecting, which clears the session it needs.
        showControls();
        tv.disconnect();
      } else if (state === 'active' && inBackground) {
        inBackground = false;
        hideControls();
        tv.connect();
      }
    });
    return () => {
      sub.remove();
      tv.disconnect();
    };
  }, [tv]);

  return { tv, status, error };
}
