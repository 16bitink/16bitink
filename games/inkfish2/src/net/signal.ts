/** Talks to /api/rooms, which introduces two browsers to each other. See server/rooms.ts. */
export type Trouble = 'offline' | 'no-room' | 'full' | 'version' | 'busy' | 'no-way' | 'lost' | 'left' | 'removed' | 'taken';
export class RoomError extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}
export interface Call { readonly id: string; readonly offer: string }

const WAIT = 8000;
async function ask(path: string, body: object = {}): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(`/api/rooms${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT) });
  } catch {
    throw new RoomError('offline');
  }
  // A page without the service answers with something else than JSON.
  const json = res.headers.get('content-type')?.includes('json') ?? false;
  if (!json) throw new RoomError('offline');
  if (res.status === 429 || res.status === 503) throw new RoomError('busy');
  if (res.status === 409) throw new RoomError('taken');
  // Only these mean that the room is gone. Trouble on the server passes, and nobody should give up a posted link for it.
  if (res.status === 403 || res.status === 404) throw new RoomError('no-room');
  if (!res.ok) throw new RoomError('offline');
  return (await res.json()) as Record<string, unknown>;
}
const isText = (v: unknown): v is string => typeof v === 'string';
const iceOf = (v: unknown): RTCIceServer[] => (Array.isArray(v) ? (v as RTCIceServer[]) : []);

/** The link behind a room, for whoever owns it. */
export interface Own { readonly owner: string; /** Visitors are announced until then. */ readonly until: number; /** What a browser needs to sign up for messages. Absent when the server sends none. */ readonly bell?: string; /** Messages are on. */ readonly rings: boolean }
export interface Seat { readonly code: string; readonly key: string; readonly ice: RTCIceServer[]; readonly own?: Own; /** The owner of the link hears that you are here. */ readonly told: boolean }
const ownOf = (owner: string | undefined, d: Record<string, unknown>): { own?: Own } =>
  owner && typeof d['until'] === 'number' ? { own: { owner, until: d['until'], rings: d['rings'] === true, ...(isText(d['bell']) ? { bell: d['bell'] } : {}) } } : {};

export async function openRoom(): Promise<Seat> {
  const d = await ask('');
  const { code, key, owner } = d;
  if (!isText(code) || !isText(key)) throw new RoomError('offline');
  return { code, key, ice: iceOf(d['ice']), told: false, ...ownOf(isText(owner) ? owner : undefined, d) };
}
/** Opens the room behind a link again. Fails with 'taken' when it is open. */
export async function reopen(code: string, owner?: string): Promise<Seat> {
  const d = await ask(`/${code}/host`, { owner });
  if (!isText(d['key'])) throw new RoomError('offline');
  return { code, key: d['key'], ice: iceOf(d['ice']), told: d['told'] === true, ...ownOf(owner, d) };
}
export async function lookAt(code: string, owner?: string): Promise<{ readonly live: boolean; readonly ice: RTCIceServer[]; readonly own?: Own }> {
  const d = await ask(`/${code}/look`, { owner });
  return { live: d['live'] === true, ice: iceOf(d['ice']), ...ownOf(owner, d) };
}
export const setBell = (code: string, owner: string, push: unknown): Promise<unknown> => ask(`/${code}/bell`, { owner, push });
export const endLink = (code: string, owner: string): Promise<unknown> => ask(`/${code}/end`, { owner });
export async function callsFor(code: string, key: string): Promise<Call[]> {
  const { calls } = await ask(`/${code}/calls`, { key, away: document.hidden });
  return Array.isArray(calls) ? (calls as Partial<Call>[]).flatMap((c) => (isText(c.id) && isText(c.offer) ? [{ id: c.id, offer: c.offer }] : [])) : [];
}
export const answer = (code: string, key: string, id: string, say: { answer: string } | { refused: 'full' }): Promise<unknown> => ask(`/${code}/answer`, { key, id, ...say });
export const closeRoom = (code: string, key: string): void => {
  // Also sent while the page closes.
  navigator.sendBeacon?.(`/api/rooms/${code}/close`, new Blob([JSON.stringify({ key })], { type: 'application/json' }));
};
export async function join(code: string, offer: string, owner?: string): Promise<{ id: string; key: string }> {
  const { id, key } = await ask(`/${code}/join`, { offer, owner });
  if (!isText(id) || !isText(key)) throw new RoomError('offline');
  return { id, key };
}
export async function answerTo(code: string, call: { id: string; key: string }): Promise<string | undefined> {
  const { answer: got, refused } = await ask(`/${code}/wait`, call);
  if (refused === 'full') throw new RoomError('full');
  return isText(got) ? got : undefined;
}
