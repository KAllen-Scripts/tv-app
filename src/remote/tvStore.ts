import * as Network from 'expo-network';
import * as SecureStore from 'expo-secure-store';
import { findLgTv, type FoundTv } from './findLgTv';

const TV = 'lg-tv';
const PAIRING_KEY = 'lg-client-key';

export const pairingKey = {
  get: () => SecureStore.getItemAsync(PAIRING_KEY),
  set: (value: string) => SecureStore.setItemAsync(PAIRING_KEY, value),
};

async function savedTv(): Promise<FoundTv | null> {
  const raw = await SecureStore.getItemAsync(TV);
  return raw ? (JSON.parse(raw) as FoundTv) : null;
}

/** The TV's address: remembered if possible, otherwise found by searching. */
export async function locateTv(search: boolean): Promise<string | null> {
  const saved = await savedTv();
  if (saved && !search) return saved.ip;

  const found = await findLgTv(await Network.getIpAddressAsync(), saved?.id);
  if (!found) return saved?.ip ?? null;
  // A pairing key belongs to one TV, so never offer it to a different one.
  if (saved && saved.id !== found.id) await SecureStore.deleteItemAsync(PAIRING_KEY);
  await SecureStore.setItemAsync(TV, JSON.stringify(found));
  return found.ip;
}
