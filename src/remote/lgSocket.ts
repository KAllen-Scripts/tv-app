/** Plain-text webOS control port. */
const LG_PORT = 3000;

/**
 * On Android, React Native adds an http://<tv-ip> Origin header by default and
 * the TV closes the socket with 1008 "invalid origin". It can't be omitted, so
 * send "null", the standard value for "not a web page".
 */
export function openLgSocket(url: string): WebSocket {
  // The third argument is React Native only, so the DOM types don't list it.
  const NativeWebSocket = WebSocket as unknown as new (
    url: string,
    protocols: string[] | undefined,
    options: { headers: Record<string, string> }
  ) => WebSocket;
  return new NativeWebSocket(url, undefined, { headers: { origin: 'null' } });
}

export const lgUrl = (ip: string) => `ws://${ip}:${LG_PORT}`;
