import { lgUrl, openLgSocket } from './lgSocket';

export type FoundTv = { ip: string; id: string };

const PROBE_TIMEOUT_MS = 1500;
const BATCH = 32;

/** Asks one address whether it is a webOS TV. Does not trigger pairing. */
function probe(ip: string): Promise<FoundTv | null> {
  return new Promise((resolve) => {
    const ws = openLgSocket(lgUrl(ip));
    let done = false;
    const finish = (result: FoundTv | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      ws.close();
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), PROBE_TIMEOUT_MS);
    ws.onerror = () => finish(null);
    ws.onclose = () => finish(null);
    ws.onopen = () => {
      if (done) ws.close();
      else ws.send(JSON.stringify({ id: 'hello', type: 'hello', payload: {} }));
    };
    ws.onmessage = (event) => {
      try {
        const { payload } = JSON.parse(String(event.data));
        const isTv = payload?.deviceOS === 'webOS' && typeof payload.deviceUUID === 'string';
        finish(isTv ? { ip, id: payload.deviceUUID } : null);
      } catch {
        finish(null);
      }
    };
  });
}

/**
 * Looks through the phone's own /24 home network for an LG TV. If `knownId` is
 * given, that TV wins over any other in the same batch.
 */
export async function findLgTv(phoneIp: string, knownId?: string): Promise<FoundTv | null> {
  const match = /^(\d+\.\d+\.\d+)\.(\d+)$/.exec(phoneIp);
  if (!match || phoneIp === '0.0.0.0') return null;
  const [, prefix, self] = match;

  const hosts: string[] = [];
  for (let n = 1; n < 255; n++) if (String(n) !== self) hosts.push(`${prefix}.${n}`);

  let fallback: FoundTv | null = null;
  for (let i = 0; i < hosts.length; i += BATCH) {
    const results = await Promise.all(hosts.slice(i, i + BATCH).map(probe));
    const found = results.filter((r) => r !== null);
    const known = found.find((tv) => tv.id === knownId);
    if (known) return known;
    fallback ??= found[0] ?? null;
    if (fallback && !knownId) return fallback;
  }
  return fallback;
}
