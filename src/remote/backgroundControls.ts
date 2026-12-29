import { PermissionsAndroid, Platform } from 'react-native';
import TvControls from '../../modules/tv-controls';
import type { LgSession } from './lgConnection';

let session: LgSession | null = null;
let asked = false;

/** The TV the controls should use, or null while there is no connection. */
export function setControlsSession(next: LgSession | null) {
  session = next;
  if (session) askPermission();
}

function askPermission() {
  // Asking briefly backgrounds the app, which reconnects and lands here again.
  if (!TvControls || asked || Platform.OS !== 'android' || Platform.Version < 33) return;
  asked = true;
  PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
}

/** Call when leaving the screen. Only shows if the TV was connected. */
export function showControls() {
  if (session) TvControls?.start(session.url, session.registration);
}

export function hideControls() {
  TvControls?.stop();
}
