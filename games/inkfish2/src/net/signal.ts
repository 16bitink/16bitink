/** Talks to /api/rooms, which introduces two browsers to each other. See server/rooms.ts. */
export type Trouble = 'offline' | 'no-room' | 'full' | 'version' | 'busy' | 'no-way' | 'lost' | 'left';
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
  if (!res.ok) throw new RoomError('no-room');
  return (await res.json()) as Record<string, unknown>;
}
const isText = (v: unknown): v is string => typeof v === 'string';
const iceOf = (v: unknown): RTCIceServer[] => (Array.isArray(v) ? (v as RTCIceServer[]) : []);

export async function openRoom(): Promise<{ code: string; key: string; ice: RTCIceServer[] }> {
  const { code, key, ice } = await ask('');
  if (!isText(code) || !isText(key)) throw new RoomError('offline');
  return { code, key, ice: iceOf(ice) };
}
export const lookAt = async (code: string): Promise<RTCIceServer[]> => iceOf((await ask(`/${code}/look`))['ice']);
export async function callsFor(code: string, key: string): Promise<Call[]> {
  const { calls } = await ask(`/${code}/calls`, { key });
  return Array.isArray(calls) ? (calls as Partial<Call>[]).flatMap((c) => (isText(c.id) && isText(c.offer) ? [{ id: c.id, offer: c.offer }] : [])) : [];
}
export const answer = (code: string, key: string, id: string, say: { answer: string } | { refused: 'full' }): Promise<unknown> => ask(`/${code}/answer`, { key, id, ...say });
export const closeRoom = (code: string, key: string): void => {
  // Also sent while the page closes.
  navigator.sendBeacon?.(`/api/rooms/${code}/close`, new Blob([JSON.stringify({ key })], { type: 'application/json' }));
};
export async function join(code: string, offer: string): Promise<{ id: string; key: string }> {
  const { id, key } = await ask(`/${code}/join`, { offer });
  if (!isText(id) || !isText(key)) throw new RoomError('offline');
  return { id, key };
}
export async function answerTo(code: string, call: { id: string; key: string }): Promise<string | undefined> {
  const { answer: got, refused } = await ask(`/${code}/wait`, call);
  if (refused === 'full') throw new RoomError('full');
  return isText(got) ? got : undefined;
}
