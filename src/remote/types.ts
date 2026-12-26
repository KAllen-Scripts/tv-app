/**
 * Every button the UI can press. Each TV brand's driver maps these to
 * its own protocol (Roku ECP, Samsung WebSocket, LG webOS, Android TV, ...).
 */
export type RemoteKey =
  | 'POWER'
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'OK'
  | 'BACK'
  | 'HOME'
  | 'MENU'
  | 'VOLUME_UP'
  | 'VOLUME_DOWN'
  | 'MUTE'
  | 'CHANNEL_UP'
  | 'CHANNEL_DOWN'
  | 'INPUT'
  | 'PLAY_PAUSE'
  | 'REWIND'
  | 'FAST_FORWARD';

/** 'pairing' means the TV is showing its allow prompt. */
export type ConnectionStatus = 'disconnected' | 'connecting' | 'pairing' | 'connected';

/** What a TV driver has to provide. The UI only talks to this. */
export interface TvConnection {
  connect(): void;
  disconnect(): void;
  /** Returns false if the TV isn't connected and the key was dropped. */
  sendKey(key: RemoteKey): boolean;
}
