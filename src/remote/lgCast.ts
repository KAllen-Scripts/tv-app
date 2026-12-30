import type { CastItem } from './types';

export type LgRequest = { uri: string; payload: Record<string, unknown> };

const openInBrowser = (url: string): LgRequest => ({
  uri: 'ssap://system.launcher/open',
  payload: { target: url },
});

/**
 * Ways to play something, best first; the next is tried if the TV refuses.
 * LG doesn't document these, and support varies between webOS versions.
 */
export function castRequests(item: CastItem): LgRequest[] {
  switch (item.kind) {
    case 'youtube':
      return [
        {
          uri: 'ssap://system.launcher/launch',
          payload: {
            id: 'youtube.leanback.v4',
            contentId: `v=${item.id}`,
            params: { contentTarget: `https://www.youtube.com/tv?v=${item.id}` },
          },
        },
        openInBrowser(`https://www.youtube.com/watch?v=${item.id}`),
      ];
    case 'video':
      return [
        {
          uri: 'ssap://media.viewer/open',
          payload: {
            target: item.url,
            title: item.title,
            description: '',
            mimeType: item.mimeType,
            iconSrc: '',
            loop: false,
          },
        },
        openInBrowser(item.url),
      ];
    case 'page':
      return [openInBrowser(item.url)];
  }
}
