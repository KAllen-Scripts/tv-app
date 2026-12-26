import { Platform } from 'react-native';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';

export type Update = { build: number; url: string };

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/** "owner/name", stamped in by the GitHub build (see app.config.js). */
const repo: string | undefined = Constants.expoConfig?.extra?.updateRepo;

/** Newer release on GitHub, or null. Always null in Expo Go and local builds. */
export async function checkForUpdate(): Promise<Update | null> {
  const isInstalledApp = Application.applicationId === Constants.expoConfig?.android?.package;
  if (Platform.OS !== 'android' || !repo || !isInstalledApp) return null;

  const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) return null;

  const release = await response.json();
  const build = Number(/^build-(\d+)$/.exec(release.tag_name)?.[1]);
  const apk = release.assets?.find((a: { name: string }) => a.name === 'tv-app.apk');
  if (!apk || !(build > Number(Application.nativeBuildVersion))) return null;
  return { build, url: apk.browser_download_url };
}

/**
 * Downloads the APK and opens Android's installer. Android itself refuses it
 * unless it is signed with the same key as the installed app.
 */
export async function installUpdate({ url }: Update) {
  const apk = await File.downloadFileAsync(url, new File(Paths.cache, 'update.apk'), {
    idempotent: true,
  });
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: apk.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}
