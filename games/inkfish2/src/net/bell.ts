/** Messages from the room to its owner, also when the game is closed. */
export type BellState = 'can' | 'install' | 'blocked' | 'no';

/** Whether this browser can get messages. On an iPhone only a page on the Home Screen can. */
export function bellState(): BellState {
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return Notification.permission === 'denied' ? 'blocked' : 'can';
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'install' : 'no';
}
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array): boolean => a !== null && a !== undefined && a.byteLength === b.length && new Uint8Array(a).every((n, i) => n === b[i]);
const bytes = (key: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

/** Asks the player, then signs this browser up. Call it from a tap. Undefined when the player says no. */
export async function signUp(key: string): Promise<PushSubscriptionJSON | undefined> {
  if ((await Notification.requestPermission()) !== 'granted') return undefined;
  await navigator.serviceWorker.register('/push-sw.js', { scope: location.pathname });
  const { pushManager } = await navigator.serviceWorker.ready;
  const want = bytes(key);
  const had = await pushManager.getSubscription();
  // Signed up with other keys: the browser refuses a second one next to it.
  if (had && !same(had.options.applicationServerKey, want)) await had.unsubscribe();
  return (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want })).toJSON();
}
