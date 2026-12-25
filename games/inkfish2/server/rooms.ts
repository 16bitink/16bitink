/**
 * Helps two browsers find each other. It only passes on the two notes that WebRTC needs to connect;
 * the game itself never goes through here. Rooms live in memory, their links in a store (links.ts).
 * No framework: the dev server and the site's API route both use it.
 */
import { createHash } from 'node:crypto';
import { LINK_LIFE, type LinkDoc, type LinkStore, type PushTo } from './links';
import { readPush, type Bell } from './push';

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
  readonly links: LinkStore;
  /** Sends messages to owners who are away. Absent: nobody is offered them. */
  readonly bell?: Bell | undefined;
  /** The page that opens a room by its code. */
  readonly page: (code: string) => string;
}
interface Call { readonly id: string; readonly key: string; readonly from: string; readonly offer: string; readonly at: number; sent: boolean; answer?: string; refused?: string }
interface Room {
  readonly key: string;
  readonly from: string;
  seen: number;
  calls: Call[];
  /** The owner of the link is its host. */
  owned: boolean;
  /** The host looks at something else. */
  away: boolean;
  /** Somebody came through its link, so the link is worth keeping. */
  used: boolean;
}
interface Count { readonly since: number; readonly n: number }

/** No letters or digits that look alike. */
export const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LONG = 5;
/** A phone may sleep while its owner sends the invite, so a quiet room stays this long. */
export const ROOM_LIFE = 10 * 60_000;
/** A host that has not asked for this long is not there: a phone in a pocket, or a closed lid. Somebody else may open the room then. */
export const QUIET = 20_000;
const CALL_LIFE = 90_000;
const MAX_ROOMS = 1000;
const MAX_CALLS = 12;
/** Waiting guests of one room from one address: a whole family, not a crowd that keeps others out. */
export const CALLS_EACH = 5;
/** A note is 2 to 6 kB, with its line for voices. */
const MAX_NOTE = 14_000;
/** All notes together, in letters, so nobody can fill the memory of the whole site. */
export const MAX_NOTES = 16_000_000;
const MINUTE = 60_000;
const DAY = 24 * 3600_000;
/** Requests from one address. Friends in one house share an address. */
export const LIMITS = { open: 10, day: 60, join: 40, miss: 30, all: 600 } as const;
/** New links a day from everybody. Each is a record in the database. */
export const LINKS_A_DAY = 20_000;
/** Rooms open at once from one address. */
export const ROOMS_EACH = 6;
const REASONS = new Set(['full', 'version']);

const reply = (status: number, body: Reply['body'] = {}): Reply => ({ status, body });
const hash = (secret: unknown): string => (typeof secret === 'string' && secret.length <= 64 ? createHash('sha256').update(secret).digest('hex') : '');
const no = (status: number, error: string): Reply => reply(status, { error });
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;

/** Whoever has one IPv6 address has a whole network of them (the first four groups), so that counts as one. */
export function network(from: string): string {
  if (!from.includes(':') || from.includes('.')) return from.slice(from.lastIndexOf(':') + 1);
  const [front = '', back] = from.toLowerCase().split('::');
  const groups = front ? front.split(':') : [];
  const rest = back ? back.split(':') : [];
  const all = back === undefined ? groups : [...groups, ...Array<string>(Math.max(0, 8 - groups.length - rest.length)).fill('0'), ...rest];
  return all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

export function makeRooms({ ice, random, links, bell, page }: RoomsConfig): { handle(ask: Ask): Promise<Reply>; size(): number } {
  const rooms = new Map<string, Room>();
  const counts = new Map<string, Count>();
  let swept = 0;
  let made: Count = { since: -Infinity, n: 0 };
  const word = (long: number): string => Array.from({ length: long }, () => LETTERS[Math.floor(random() * LETTERS.length)]!).join('');

  function sweep(now: number): void {
    if (now - swept < 10_000) return;
    swept = now;
    for (const [code, r] of rooms) {
      if (now - r.seen > ROOM_LIFE) rooms.delete(code);
      else r.calls = r.calls.filter((c) => now - c.at < CALL_LIFE);
    }
    for (const [k, c] of counts) if (now - c.since >= (k.startsWith('day ') ? DAY : MINUTE)) counts.delete(k);
  }
  /** False once this address has asked too often. */
  function allowed(kind: keyof typeof LIMITS, from: string, now: number): boolean {
    const k = `${kind} ${from}`;
    const old = counts.get(k);
    const c = old && now - old.since < (kind === 'day' ? DAY : MINUTE) ? { since: old.since, n: old.n + 1 } : { since: now, n: 1 };
    counts.set(k, c);
    return c.n <= LIMITS[kind];
  }

  /** That was no wrong code after all. */
  const refund = (from: string): void => {
    const c = counts.get(`miss ${from}`);
    if (c) counts.set(`miss ${from}`, { since: c.since, n: Math.max(0, c.n - 1) });
  };
  const notes = (): number => [...rooms.values()].reduce((sum, r) => sum + r.calls.reduce((n, c) => n + c.offer.length + (c.answer?.length ?? 0), 0), 0);

  /** Used up its wrong codes for this minute. */
  const guessing = (from: string, now: number): boolean => {
    const c = counts.get(`miss ${from}`);
    return c !== undefined && now - c.since < MINUTE && c.n >= LIMITS.miss;
  };

  const crowded = (from: string): boolean => rooms.size >= MAX_ROOMS || [...rooms.values()].filter((r) => r.from === from).length >= ROOMS_EACH;
  /** The room, if its host is there. */
  const alive = (code: string, now: number): Room | undefined => {
    const r = rooms.get(code);
    return r && now - r.seen < QUIET ? r : undefined;
  };
  function seat(code: string, from: string, now: number, owned: boolean): string {
    const key = word(24);
    rooms.set(code, { key, from, seen: now, calls: [], owned, away: false, used: false });
    return key;
  }
  /** A new room with a new link. */
  async function open(from: string, now: number): Promise<Reply> {
    if (crowded(from)) return no(503, 'busy');
    if (now - made.since >= DAY) made = { since: now, n: 0 };
    if (made.n >= LINKS_A_DAY) return no(503, 'busy');
    made = { since: made.since, n: made.n + 1 };
    const owner = word(32);
    const until = now + LINK_LIFE;
    for (let tries = 0; tries < 5; tries++) {
      const code = word(CODE_LONG);
      if (rooms.has(code) || !(await links.create({ code, owner: hash(owner), until, keep: until, bells: 0, belled: 0 }))) continue;
      // Others may have opened rooms while the link was written.
      if (crowded(from)) return no(503, 'busy');
      const key = seat(code, from, now, true);
      return reply(200, { code, key, owner, until, bell: bell?.key, ice: await ice() });
    }
    return no(503, 'busy');
  }
  /** People can play while the store has trouble: what it should have remembered is lost, not the room. */
  const tryTo = async <T>(work: Promise<T>): Promise<T | undefined> => {
    try {
      return await work;
    } catch (err) {
      console.warn('[rooms] the store failed', err instanceof Error ? err.message : 'unknown');
      return undefined;
    }
  };
  async function send(code: string, to: PushTo): Promise<void> {
    if ((await bell?.send(to, { title: 'Somebody is in your InkFish 2 room', body: 'Tap to swim with them.', url: page(code) })) === 'gone') await links.mute(code, to.endpoint);
  }
  /** Tells the owner that somebody came, if they want to know and were not told just now. */
  async function ring(code: string, now: number): Promise<boolean> {
    const to = bell && (await tryTo(links.ring(code, now)));
    if (!to) return false;
    // The visitor does not wait for this.
    send(code, to).catch((err: unknown) => console.warn('[rooms] message', err instanceof Error ? err.message : 'unknown'));
    return true;
  }
  /** Opens the room behind a link again. The first one to come does this, or the owner. */
  async function host(code: string, secret: unknown, from: string, now: number): Promise<Reply> {
    if (alive(code, now)) return no(409, 'open already');
    if (crowded(from)) return no(503, 'busy');
    const link = await tried(code, from, now);
    if (!link) return no(404, 'no room');
    const mine = link.owner === hash(secret);
    // Somebody may have been quicker. From here to `seat` nothing waits, so only one can win.
    if (alive(code, now)) return no(409, 'open already');
    if (crowded(from)) return no(503, 'busy');
    const key = seat(code, from, now, mine);
    if (mine) await tryTo(links.renew(code, link.owner, now));
    else await keep(code, now);
    const told = !mine && (await ring(code, now));
    return reply(200, { key, told, ice: await ice(), ...(mine ? { until: now + LINK_LIFE, bell: bell?.key, rings: link.push !== undefined } : {}) });
  }
  async function look(code: string, secret: unknown, from: string, now: number): Promise<Reply> {
    const live = alive(code, now) !== undefined;
    if (live && typeof secret !== 'string') return reply(200, { live, ice: await ice() });
    const link = live ? await links.find(code, now) : await tried(code, from, now);
    if (!live && !link) return no(404, 'no room');
    const mine = link !== undefined && link.owner === hash(secret);
    return reply(200, { live, ice: await ice(), ...(mine ? { until: link.until, bell: bell?.key, rings: link.push !== undefined } : {}) });
  }
  /** Finds a link for somebody who may be guessing. It counts as a wrong code until it is found, or many questions at once would slip through. */
  async function tried(code: string, from: string, now: number): Promise<LinkDoc | undefined> {
    allowed('miss', from, now);
    const link = await links.find(code, now);
    if (link) refund(from);
    return link;
  }
  /** The first visitor makes a link last. */
  async function keep(code: string, now: number): Promise<void> {
    const room = rooms.get(code);
    if (!room || room.used) return;
    room.used = true;
    await tryTo(links.use(code, now));
  }
  /** What the owner may change about the link, whether the room is open or not. */
  async function ownerAsks(code: string, action: string, body: Record<string, unknown>, now: number): Promise<Reply> {
    const owner = hash(body['owner']);
    if (action === 'end') {
      if (!(await links.end(code, owner))) return no(403, 'not yours');
      // A stranger who sat down in the room loses it with the link. Who is already swimming there swims on.
      if (rooms.get(code)?.owned === false) rooms.delete(code);
      return reply(200);
    }
    const to = body['push'] === null ? null : readPush(body['push']);
    if (to === undefined) return no(400, 'bad address');
    if (!(await links.bell(code, owner, to))) return no(403, 'not yours');
    // Who wants messages has posted the link somewhere, so it is worth keeping.
    if (to) await links.use(code, now);
    return reply(200);
  }

  function hostAsks(room: Room, code: string, action: string, body: Record<string, unknown>, now: number): Reply {
    if (body['key'] !== room.key) return no(403, 'not yours');
    room.seen = now;
    room.away = body['away'] === true;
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

  async function guestAsks(room: Room, code: string, action: string, body: Record<string, unknown>, from: string, now: number): Promise<Reply> {
    if (action === 'join') {
      if (!text(body['offer'], MAX_NOTE)) return no(400, 'bad offer');
      if (!allowed('join', from, now)) return no(429, 'slow down');
      if (room.calls.length >= MAX_CALLS || room.calls.filter((c) => c.from === from).length >= CALLS_EACH || notes() >= MAX_NOTES) return no(429, 'busy');
      const call: Call = { id: word(12), key: word(24), from, offer: body['offer'], at: now, sent: false };
      room.calls = [...room.calls, call];
      await keep(code, now);
      // The owner may leave again while the others play on, so coming as a guest does not end the messages.
      const mine = typeof body['owner'] === 'string' && (await tryTo(links.find(code, now)))?.owner === hash(body['owner']);
      if (!mine && (!room.owned || room.away)) await ring(code, now);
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
    async handle({ path, body, from: address, now }) {
      const from = network(address);
      sweep(now);
      if (!allowed('all', from, now)) return no(429, 'slow down');
      if (path === '') return allowed('open', from, now) && allowed('day', from, now) ? open(from, now) : no(429, 'slow down');
      const [, code = '', action = '', extra] = path.split('/');
      const asked = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
      if (extra !== undefined || !/^[A-Z2-9]+$/.test(code) || code.length !== CODE_LONG) return no(404, 'no room');
      const room = rooms.get(code);
      // Whoever guesses codes learns nothing more after some misses, not even from a hit. A host shows its key and goes on.
      if (guessing(from, now) && !(room && asked['key'] === room.key)) return no(429, 'slow down');
      if (action === 'look') return look(code, asked['owner'], from, now);
      if (action === 'host') return allowed('open', from, now) ? host(code, asked['owner'], from, now) : no(429, 'slow down');
      if (action === 'bell' || action === 'end') return ownerAsks(code, action, asked, now);
      if (!room) {
        allowed('miss', from, now);
        return no(404, 'no room');
      }
      if (action === 'calls' || action === 'answer' || action === 'close') return hostAsks(room, code, action, asked, now);
      if (action === 'join' || action === 'wait') return guestAsks(room, code, action, asked, from, now);
      return no(404, 'no such thing');
    },
  };
}
