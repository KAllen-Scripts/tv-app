import type { CastItem } from '../remote/types';

const VIDEO_TYPES: Record<string, string> = {
  m3u8: 'application/vnd.apple.mpegurl',
  mpd: 'application/dash+xml',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
};

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

/** The first link in pasted or shared text, which often has a title around it. */
export function findLink(text: string): string | null {
  const found = /https?:\/\/[^\s<>"]+/i.exec(text)?.[0].replace(/[.,;!?'\])]+$/, '');
  if (found) return parse(found) ? found : null;
  // Typed without https://, such as example.com/video
  const typed = text.trim();
  return /^[\w-]+(\.[\w-]+)+([/?#:]\S*)?$/.test(typed) && parse(`https://${typed}`)
    ? `https://${typed}`
    : null;
}

export function youtubeId(link: string): string | null {
  const url = parse(link);
  if (!url) return null;
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id: string | null | undefined;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v') ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function extension(link: string) {
  const file = parse(link)?.pathname.split('/').pop() ?? '';
  return /\.(\w+)$/.exec(file)?.[1].toLowerCase() ?? '';
}

export const isVideoLink = (link: string) => extension(link) in VIDEO_TYPES;

/** Videos without a recognisable ending are assumed to be MP4, the most common. */
export function videoItem(url: string): CastItem {
  return { kind: 'video', url, mimeType: VIDEO_TYPES[extension(url)] ?? 'video/mp4', title: videoLabel(url) };
}

/** File name if there is one, otherwise the site. */
export function videoLabel(link: string) {
  const url = parse(link);
  if (!url) return link;
  const file = url.pathname.split('/').pop();
  try {
    return file ? decodeURIComponent(file) : url.hostname;
  } catch {
    return file || url.hostname;
  }
}

export const hostOf = (link: string) => parse(link)?.hostname ?? '';

/** Same video again, usually with a fresh token in the query. */
export function sameVideo(a: string, b: string) {
  const [x, y] = [parse(a), parse(b)];
  if (!x || !y) return a === b;
  // Without a file name, the query may be all that tells two videos apart.
  if (!isVideoLink(a) || !isVideoLink(b)) return a === b;
  return x.host === y.host && x.pathname === y.pathname;
}
