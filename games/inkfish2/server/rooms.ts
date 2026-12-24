/**
 * Helps two browsers find each other. It only passes on the two notes that WebRTC needs to connect;
 * the game itself never goes through here. Kept in memory, no graphics, no framework: the dev server
 * uses it now and an API route of the site can use it later.
 */
export interface Reply { readonly status: number; readonly body: Readonly<Record<string, unknown>> }
export interface Ask {
  /** What comes after /api/rooms, like '' or '/ABCDE/calls'. */
  readonly path: string;
  readonly body: unknown;
  /** Who asks: the network address. Only used to count requests. Behind a proxy this must be the visitor's address, not the proxy's, or everybody shares one limit. */
  readonly from: string;
  readonly now: number;
}
export interface RoomsConfig {
  /** STUN and TURN servers for whoever is in a room. */
  readonly ice: () => Promise<readonly unknown[]>;
  /** Random numbers from 0 to 1, safe enough for secrets. */
  readonly random: () => number;
}
interface Call { readonly id: string; readonly key: string; readonly offer: string; readonly at: number; sent: boolean; answer?: string; refused?: string }
interface Room { readonly key: string; readonly from: string; seen: number; calls: Call[] }
interface Count { readonly since: number; readonly n: number }

/** No letters or digits that look alike. */
export const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LONG = 5;
/** A phone may sleep while its owner sends the invite, so a quiet room stays this long. */
export const ROOM_LIFE = 10 * 60_000;
const CALL_LIFE = 90_000;
const MAX_ROOMS = 2000;
const MAX_CALLS = 12;
const MAX_NOTE = 16_000;
const MINUTE = 60_000;
/** Requests a minute from one address. Friends in one house share an address. */
export const LIMITS = { open: 10, miss: 30, all: 600 } as const;
/** Rooms open at once from one address. */
export const ROOMS_EACH = 6;
const REASONS = new Set(['full', 'version']);

const reply = (status: number, body: Reply['body'] = {}): Reply => ({ status, body });
const no = (status: number, error: string): Reply => reply(status, { error });
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;

export function makeRooms({ ice, random }: RoomsConfig): { handle(ask: Ask): Promise<Reply>; size(): number } {
  const rooms = new Map<string, Room>();
  const counts = new Map<string, Count>();
  let swept = 0;
  const word = (long: number): string => Array.from({ length: long }, () => LETTERS[Math.floor(random() * LETTERS.length)]!).join('');

  function sweep(now: number): void {
    if (now - swept < 10_000) return;
    swept = now;
    for (const [code, r] of rooms) {
      if (now - r.seen > ROOM_LIFE) rooms.delete(code);
      else r.calls = r.calls.filter((c) => now - c.at < CALL_LIFE);
    }
    for (const [k, c] of counts) if (now - c.since >= MINUTE) counts.delete(k);
  }
  /** False once this address has asked too often. */
  function allowed(kind: keyof typeof LIMITS, from: string, now: number): boolean {
    const k = `${kind} ${from}`;
    const old = counts.get(k);
    const c = old && now - old.since < MINUTE ? { since: old.since, n: old.n + 1 } : { since: now, n: 1 };
    counts.set(k, c);
    return c.n <= LIMITS[kind];
  }

  /** Used up its wrong codes for this minute. */
  const guessing = (from: string, now: number): boolean => {
    const c = counts.get(`miss ${from}`);
    return c !== undefined && now - c.since < MINUTE && c.n >= LIMITS.miss;
  };

  async function open(from: string, now: number): Promise<Reply> {
    if (rooms.size >= MAX_ROOMS || [...rooms.values()].filter((r) => r.from === from).length >= ROOMS_EACH) return no(503, 'busy');
    let code = word(CODE_LONG);
    while (rooms.has(code)) code = word(CODE_LONG);
    const key = word(24);
    rooms.set(code, { key, from, seen: now, calls: [] });
    return reply(200, { code, key, ice: await ice() });
  }

  function hostAsks(room: Room, code: string, action: string, body: Record<string, unknown>, now: number): Reply {
    if (body['key'] !== room.key) return no(403, 'not yours');
    room.seen = now;
    if (action === 'close') {
      rooms.delete(code);
      return reply(200);
    }
    if (action === 'calls') {
      const fresh = room.calls.filter((c) => !c.sent);
      for (const c of fresh) c.sent = true;
      return reply(200, { calls: fresh.map(({ id, offer }) => ({ id, offer })) });
    }
    const call = room.calls.find((c) => c.id === body['id']);
    if (!call) return no(404, 'gone');
    if (text(body['answer'], MAX_NOTE)) call.answer = body['answer'];
    else if (typeof body['refused'] === 'string' && REASONS.has(body['refused'])) call.refused = body['refused'];
    else return no(400, 'bad answer');
    return reply(200);
  }

  function guestAsks(room: Room, action: string, body: Record<string, unknown>, now: number): Reply {
    if (action === 'join') {
      if (!text(body['offer'], MAX_NOTE)) return no(400, 'bad offer');
      if (room.calls.length >= MAX_CALLS) return no(429, 'busy');
      const call: Call = { id: word(12), key: word(24), offer: body['offer'], at: now, sent: false };
      room.calls = [...room.calls, call];
      return reply(200, { id: call.id, key: call.key });
    }
    const call = room.calls.find((c) => c.id === body['id'] && c.key === body['key']);
    if (!call) return no(404, 'gone');
    if (!call.answer && !call.refused) return reply(200, {});
    room.calls = room.calls.filter((c) => c !== call);
    return reply(200, call.answer ? { answer: call.answer } : { refused: call.refused });
  }

  return {
    size: () => rooms.size,
    async handle({ path, body, from, now }) {
      sweep(now);
      if (!allowed('all', from, now)) return no(429, 'slow down');
      if (path === '') return allowed('open', from, now) ? open(from, now) : no(429, 'slow down');
      const [, code = '', action = '', extra] = path.split('/');
      const asked = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
      if (extra !== undefined || !/^[A-Z2-9]+$/.test(code) || code.length !== CODE_LONG) return no(404, 'no room');
      const room = rooms.get(code);
      // Whoever guesses codes learns nothing more after some misses, not even from a hit. A host shows its key and goes on.
      if (guessing(from, now) && !(room && asked['key'] === room.key)) return no(429, 'slow down');
      if (!room) {
        allowed('miss', from, now);
        return no(404, 'no room');
      }
      if (action === 'look') return reply(200, { ice: await ice() });
      if (action === 'calls' || action === 'answer' || action === 'close') return hostAsks(room, code, action, asked, now);
      if (action === 'join' || action === 'wait') return guestAsks(room, action, asked, now);
      return no(404, 'no such thing');
    },
  };
}
