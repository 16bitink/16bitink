/** What this device remembers about playing with friends: who you are, and the link that is yours. */
import { browserStore } from '../logic/save';
import type { Mine } from '../net/room';
import { isDevice, isPaint } from './messages';
import { cleanName, isCode } from './rules';

export const PARTY_KEY = 'inkfish2:party';
export const LINK_KEY = 'inkfish2:link';
const DEVICE_KEY = 'inkfish2:device';

function read(key: string): Record<string, unknown> {
  try {
    const d: unknown = JSON.parse(browserStore()?.getItem(key) ?? '{}');
    return typeof d === 'object' && d !== null ? (d as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
function write(key: string, value: unknown): void {
  try {
    browserStore()?.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('[inkfish2] could not remember', key, err);
  }
}

export interface Me { readonly name: string; /** Against each other. */ readonly fish: string; /** In a team. Left out: the last one you won. */ readonly mate?: string; readonly color?: number }
export function remembered(): Me {
  const d = read(PARTY_KEY);
  return { name: typeof d['name'] === 'string' ? cleanName(d['name']) : '', fish: typeof d['fish'] === 'string' ? d['fish'] : '', ...(typeof d['mate'] === 'string' ? { mate: d['mate'] } : {}), ...(isPaint(d['color']) ? { color: d['color'] } : {}) };
}
export const remember = (me: Me): void => write(PARTY_KEY, me);

export function myLink(): Mine | undefined {
  const { code, owner } = read(LINK_KEY);
  return typeof code === 'string' && isCode(code) && typeof owner === 'string' && /^[A-Z2-9]{32}$/.test(owner) ? { code, owner } : undefined;
}
export const keepLink = (mine: Mine | undefined): void => write(LINK_KEY, mine ?? {});

/** A random name for this device, so a host knows somebody who left a round and comes back. Nobody but the host gets it. */
export function deviceName(): { who?: string } {
  try {
    const store = browserStore();
    const had = store?.getItem(DEVICE_KEY);
    if (isDevice(had)) return { who: had };
    const who = [...crypto.getRandomValues(new Uint8Array(12))].map((n) => n.toString(16).padStart(2, '0')).join('');
    store?.setItem(DEVICE_KEY, who);
    return { who };
  } catch (err) {
    console.warn('[inkfish2] could not remember this device', err);
    return {};
  }
}
