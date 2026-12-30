import type { ComponentType } from 'react';
import type { NativeSyntheticEvent, ViewProps } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

/** A request the page made that looks like video. */
export type MediaRequest = { url: string };

export type PageScannerProps = ViewProps & {
  url: string;
  onMedia: (event: NativeSyntheticEvent<MediaRequest>) => void;
  /** Fires when a page starts loading, including after tapping a link. */
  onPageStart: (event: NativeSyntheticEvent<{ url: string }>) => void;
  onPageError: (event: NativeSyntheticEvent<{ message: string }>) => void;
};

/**
 * A browser view that reports video requests, including those from embedded
 * players. Null on iOS and in Expo Go.
 */
export const PageScanner: ComponentType<PageScannerProps> | null = requireOptionalNativeModule('PageScanner')
  ? requireNativeView<PageScannerProps>('PageScanner')
  : null;
