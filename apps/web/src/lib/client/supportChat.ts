/**
 * Support chat in the browser (Reponly widget, see lib/support.ts). The
 * widget keeps its own session once a player is identified, so a token is
 * fetched only when who is signed in changes, or once a day to stay fresh.
 */

type ReponlyCommand = 'identify' | 'logout' | 'setTheme' | 'open' | 'close' | 'toggle';

interface ReponlyApi {
  q?: unknown[][];
  identify?: (token: string) => void;
  logout?: () => void;
}

declare global {
  interface Window {
    Reponly?: ReponlyApi;
  }
}

/** Which account this browser last identified to the chat, and when. */
export interface IdentifiedMark {
  readonly id: string;
  readonly at: number;
}

export type SupportAction = 'identify' | 'logout' | 'none';

const MARK_KEY = '16bitink:support-identified';
export const REIDENTIFY_MS = 24 * 60 * 60 * 1000;

/** What to tell the widget, given who is signed in now (null: nobody) and who it last knew. */
export function supportAction(userId: string | null, mark: IdentifiedMark | null, now: number): SupportAction {
  if (!userId) return mark ? 'logout' : 'none';
  if (!mark || mark.id !== userId || now - mark.at >= REIDENTIFY_MS) return 'identify';
  return 'none';
}

export function parseMark(raw: string | null): IdentifiedMark | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<IdentifiedMark>;
    return typeof v.id === 'string' && typeof v.at === 'number' ? { id: v.id, at: v.at } : null;
  } catch {
    return null;
  }
}

/** Calls the widget, or queues the call until widget.js has loaded (Reponly reads `q` on start). */
function reponly(command: ReponlyCommand, ...args: unknown[]): void {
  const api = window.Reponly ?? { q: [] };
  window.Reponly = api;
  const fn = api[command as keyof ReponlyApi];
  if (typeof fn === 'function') (fn as (...a: unknown[]) => void)(...args);
  else (api.q ??= []).push([command, ...args]);
}

function readMark(): IdentifiedMark | null {
  try {
    return parseMark(localStorage.getItem(MARK_KEY));
  } catch {
    return null;
  }
}

function writeMark(mark: IdentifiedMark | null): void {
  try {
    if (mark) localStorage.setItem(MARK_KEY, JSON.stringify(mark));
    else localStorage.removeItem(MARK_KEY);
  } catch (err) {
    console.warn('[16bit.ink] could not remember the support chat sign-in', err);
  }
}

async function signedInId(): Promise<string | null | undefined> {
  const res = await fetch('/api/me', { credentials: 'same-origin' });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { signedIn?: boolean; id?: string } } | null;
  if (!res.ok || !body?.success) return undefined;
  return body.data?.signedIn && typeof body.data.id === 'string' ? body.data.id : null;
}

async function identityToken(): Promise<string | null> {
  const res = await fetch('/api/support/identity', { method: 'POST', credentials: 'same-origin' });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { identityToken?: string } | null } | null;
  if (!res.ok || !body?.success) throw new Error(`Support chat sign-in failed (${res.status})`);
  return body.data?.identityToken ?? null;
}

/** Links the chat to the signed-in player (or forgets one who signed out elsewhere). Never throws: the chat works anonymously. */
export async function syncSupportIdentity(): Promise<void> {
  try {
    const userId = await signedInId();
    if (userId === undefined) return; // Could not tell: leave the chat as it is.
    const action = supportAction(userId, readMark(), Date.now());
    if (action === 'logout') signOutOfSupport();
    if (action !== 'identify' || !userId) return;
    const token = await identityToken();
    if (!token) return;
    reponly('identify', token);
    writeMark({ id: userId, at: Date.now() });
  } catch (err) {
    console.warn('[16bit.ink] support chat stays anonymous', err);
  }
}

/** On sign-out: the next person on this browser starts a fresh chat. */
export function signOutOfSupport(): void {
  reponly('logout');
  writeMark(null);
}
