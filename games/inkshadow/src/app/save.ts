import type { KeyValueStore } from '@16bitink/game-sdk';
import { freshProfile, parseProfile, serializeProfile, type Profile } from '../sim/profile';

export const SAVE_KEY = 'inkshadow.save';

/** The kept profile from storage; a fresh one when missing or unreadable (bad data is never trusted). */
export function loadProfile(store: KeyValueStore | undefined): { profile: Profile; found: boolean } {
  const raw = store?.getItem(SAVE_KEY);
  if (!raw) return { profile: freshProfile(), found: false };
  try {
    const res = parseProfile(JSON.parse(raw) as unknown);
    if (res.ok) return { profile: res.profile, found: true };
    console.warn('[inkshadow] save ignored:', res.error);
  } catch (e) {
    console.warn('[inkshadow] save unreadable:', e);
  }
  return { profile: freshProfile(), found: false };
}

export function saveProfile(store: KeyValueStore | undefined, p: Profile): void {
  try {
    store?.setItem(SAVE_KEY, serializeProfile(p));
  } catch (e) {
    console.warn('[inkshadow] save failed:', e);
  }
}
