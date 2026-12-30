import { castRequests, type LgRequest } from './lgCast';
import { lgUrl, openLgSocket } from './lgSocket';
import type { ConnectionStatus, RemoteKey, TvConnection } from './types';

/** Where the pairing key lives. Injected so this file has no native imports. */
export interface KeyStore {
  get(): Promise<string | null>;
  set(value: string): Promise<void>;
}

/** What a second connection needs to reach the TV without pairing again. */
export type LgSession = { url: string; registration: string };

type Options = {
  /** TV address. `search` is true when the remembered one isn't answering. */
  locate: (search: boolean) => Promise<string | null>;
  keyStore: KeyStore;
  onStatus: (status: ConnectionStatus) => void;
  onError: (message: string) => void;
  onReady: (session: LgSession) => void;
};

type Message = {
  id?: string;
  type?: string;
  error?: string;
  payload?: Record<string, unknown>;
};

const CONNECT_TIMEOUT_MS = 6000;
const RETRY_MS = 5000;
const REQUEST_TIMEOUT_MS = 8000;
/** Search the network on the first failure, then only on every Nth. */
const SEARCH_EVERY = 12;

/** Dev-only trace, shown in the Expo terminal. Never pass the pairing key. */
const log = (...args: unknown[]) => {
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.log('[tv]', ...args);
};

/** Names understood by the webOS button-input socket. */
const BUTTONS: Record<Exclude<RemoteKey, 'POWER' | 'PLAY_PAUSE'>, string> = {
  UP: 'UP',
  DOWN: 'DOWN',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
  OK: 'ENTER',
  BACK: 'BACK',
  HOME: 'HOME',
  MENU: 'MENU',
  VOLUME_UP: 'VOLUMEUP',
  VOLUME_DOWN: 'VOLUMEDOWN',
  MUTE: 'MUTE',
  CHANNEL_UP: 'CHANNELUP',
  CHANNEL_DOWN: 'CHANNELDOWN',
  INPUT: 'INPUT_HUB',
  REWIND: 'REWIND',
  FAST_FORWARD: 'FASTFORWARD',
};

const MANIFEST = {
  manifestVersion: 1,
  appVersion: '1.0',
  appId: 'com.tvapp.remote',
  vendorId: 'tvapp',
  localizedAppNames: { '': 'TV Remote App' },
  permissions: [
    'LAUNCH',
    'CONTROL_AUDIO',
    'CONTROL_POWER',
    'CONTROL_INPUT_JOYSTICK',
    'CONTROL_INPUT_MEDIA_PLAYBACK',
    'CONTROL_INPUT_TV',
    'CONTROL_INPUT_TEXT',
    'CONTROL_MOUSE_AND_KEYBOARD',
    'READ_INSTALLED_APPS',
    'READ_RUNNING_APPS',
  ],
};

const registerMessage = (key: string | null) =>
  JSON.stringify({
    id: 'register',
    type: 'register',
    payload: { pairingType: 'PROMPT', 'client-key': key ?? undefined, manifest: MANIFEST },
  });

/**
 * LG webOS driver. One socket carries pairing and commands; the TV then hands
 * out a second socket for button presses.
 */
export function createLgConnection({ locate, keyStore, onStatus, onError, onReady }: Options): TvConnection {
  let main: WebSocket | null = null;
  let input: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let ready = false;
  let playing = true;
  let failures = 0;
  // Bumped on every connect/disconnect so events from old sockets are ignored.
  let session = 0;

  type Reply = { resolve: () => void; reject: (error: Error) => void };
  const replies = new Map<string, Reply>();
  let requests = 0;

  /** Sends one request to the TV and waits for its answer. */
  function request({ uri, payload }: LgRequest): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!ready || !main) {
        reject(new Error('Not connected to the TV'));
        return;
      }
      const id = `request-${++requests}`;
      const timeout = setTimeout(() => replies.get(id)?.reject(new Error('No reply from TV')), REQUEST_TIMEOUT_MS);
      const finish = () => {
        clearTimeout(timeout);
        replies.delete(id);
      };
      replies.set(id, {
        resolve: () => {
          finish();
          resolve();
        },
        reject: (error) => {
          finish();
          reject(error);
        },
      });
      main.send(JSON.stringify({ id, type: 'request', uri, payload }));
    });
  }

  function closeAll() {
    session++;
    clearTimeout(timer);
    ready = false;
    replies.forEach((reply) => reply.reject(new Error('Lost the connection to the TV')));
    main?.close();
    input?.close();
    main = null;
    input = null;
  }

  function fail(retry: boolean, message?: string) {
    closeAll();
    failures++;
    onStatus('disconnected');
    if (message) onError(message);
    if (retry) timer = setTimeout(connect, RETRY_MS);
  }

  async function connect() {
    closeAll();
    const mine = session;
    onStatus('connecting');

    const ip = await locate(failures % SEARCH_EVERY === 1).catch(() => null);
    if (mine !== session) return;
    if (!ip) {
      fail(true, 'No LG TV found on this Wi-Fi');
      return;
    }
    let key = await keyStore.get().catch(() => null);
    if (mine !== session) return;
    log('connecting to', ip);

    let pairing = false;
    let reason: string | undefined;
    log('have saved pairing:', key !== null);
    const ws = openLgSocket(lgUrl(ip));
    main = ws;
    timer = setTimeout(() => {
      log('timed out before pairing; socket state', ws.readyState);
      fail(true, 'No reply from TV · tap to retry');
    }, CONNECT_TIMEOUT_MS);

    ws.onerror = (event) => {
      const { message } = event as unknown as { message?: string };
      log('socket error:', message);
      reason = message;
    };

    ws.onopen = () => {
      if (mine !== session) return;
      log('socket open, registering');
      ws.send(registerMessage(key));
    };

    ws.onclose = (event) => {
      log('socket closed', event.code, event.reason, mine === session ? '' : '(old)');
      // If the prompt was dismissed, wait for a tap instead of prompting again.
      if (mine === session) fail(!pairing, pairing ? 'Pairing was not accepted' : reason);
    };

    ws.onmessage = (event) => {
      if (mine !== session) return;
      const msg: Message = JSON.parse(String(event.data));
      log('message', msg.id, msg.type, msg.error ?? '', Object.keys(msg.payload ?? {}).join());

      const reply = msg.id ? replies.get(msg.id) : undefined;
      if (reply) {
        if (msg.type === 'error' || msg.payload?.returnValue === false) {
          reply.reject(new Error(`TV said: ${msg.error ?? msg.payload?.errorText ?? 'no'}`));
        } else {
          reply.resolve();
        }
      } else if (msg.type === 'error') {
        if (msg.id === 'register') fail(false, 'Pairing was not accepted');
        else if (msg.id === 'input') fail(false, `TV refused button control: ${msg.error}`);
        else onError(`TV said: ${msg.error}`);
      } else if (msg.type === 'registered') {
        pairing = false;
        const newKey = msg.payload?.['client-key'];
        if (typeof newKey === 'string' && newKey !== key) {
          key = newKey;
          keyStore.set(newKey).catch(() => onError('Could not save pairing'));
        }
        onStatus('connecting');
        clearTimeout(timer);
        timer = setTimeout(() => fail(true), CONNECT_TIMEOUT_MS);
        ws.send(
          JSON.stringify({
            id: 'input',
            type: 'request',
            uri: 'ssap://com.webos.service.networkinput/getPointerInputSocket',
          })
        );
      } else if (msg.id === 'register' && msg.payload?.pairingType) {
        // Someone has to walk through the prompt on the TV, so stop the clock.
        pairing = true;
        clearTimeout(timer);
        onStatus('pairing');
      } else if (msg.id === 'input' && typeof msg.payload?.socketPath === 'string') {
        const buttons = openLgSocket(msg.payload.socketPath);
        input = buttons;
        buttons.onerror = (e) => log('button socket error:', (e as unknown as { message?: string }).message);
        buttons.onopen = () => {
          if (mine !== session) return;
          clearTimeout(timer);
          ready = true;
          failures = 0;
          log('ready');
          onStatus('connected');
          onReady({ url: lgUrl(ip), registration: registerMessage(key) });
        };
        buttons.onclose = () => {
          if (mine === session) fail(true);
        };
      }
    };
  }

  return {
    connect,
    disconnect() {
      closeAll();
      onStatus('disconnected');
    },
    sendKey(key) {
      if (!ready || !main || !input) return false;
      if (key === 'POWER') {
        main.send(JSON.stringify({ id: 'power', type: 'request', uri: 'ssap://system/turnOff' }));
        return true;
      }
      let name: string;
      if (key === 'PLAY_PAUSE') {
        // The TV has separate keys and does not report playback state here.
        name = playing ? 'PAUSE' : 'PLAY';
        playing = !playing;
      } else {
        name = BUTTONS[key];
      }
      input.send(`type:button\nname:${name}\n\n`);
      return true;
    },
    async cast(item) {
      const mine = session;
      let refusal: unknown;
      for (const attempt of castRequests(item)) {
        try {
          return await request(attempt);
        } catch (error) {
          log('cast attempt failed:', attempt.uri, error);
          // Don't replay it on a new connection.
          if (mine !== session) throw error;
          refusal = error;
        }
      }
      throw refusal;
    },
  };
}
