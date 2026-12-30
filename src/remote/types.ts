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

/** Something the TV can fetch and show by itself. */
export type CastItem =
  | { kind: 'video'; url: string; mimeType: string; title: string }
  | { kind: 'youtube'; id: string }
  | { kind: 'page'; url: string };

/** What a TV driver has to provide. The UI only talks to this. */
export interface TvConnection {
  connect(): void;
  disconnect(): void;
  /** Returns false if the TV isn't connected and the key was dropped. */
  sendKey(key: RemoteKey): boolean;
  /**
   * Resolves once the TV accepts the request, which doesn't guarantee that it
   * can play it. Rejects with a message to show.
   */
  cast(item: CastItem): Promise<void>;
}
