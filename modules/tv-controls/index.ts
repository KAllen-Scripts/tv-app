import { requireOptionalNativeModule } from 'expo';

type TvControlsModule = {
  start(url: string, registration: string): void;
  stop(): void;
};

/** Notification-shade controls. Null on iOS and in Expo Go. */
export default requireOptionalNativeModule<TvControlsModule>('TvControls');
