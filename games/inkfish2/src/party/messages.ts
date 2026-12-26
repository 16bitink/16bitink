/**
 * What the screens tell each other. Everything that arrives is checked here first: it comes from another
 * person's browser and may hold anything. Positions travel as whole hundredths to keep messages short.
 */
import type { CrabMood } from '../logic/crab';
import type { FishId } from '../logic/evolve';
import { cleanName, FISHES, MAX_PLAYERS, NAME_LONG, PAINTS } from './rules';
import { mapOf } from './maps';
import { BOOSTS, type BoostId } from './boosts';
import { EVENTS, type EventId } from './events';
import { isMode, type ModeId } from './modes';

export type Phase = 'lobby' | 'play' | 'end';
export interface PlayerCard { readonly id: number; readonly name: string; readonly fish: FishId; /** Which of the paints. Nobody else in the room has it. */ readonly color: number; /** Their microphone is on. */ readonly mic: boolean; /** They have the full game, which opens every map for the room. */ readonly full: boolean }
export interface Swimmer { readonly id: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number; readonly points: number; readonly safe: boolean; /** Goes up with every return after a bite. */ readonly life: number; /** 0: out of this round, and only watching. */ readonly lives: number; /** The power-up it has, and for how many seconds. */ readonly boost: BoostId | null; readonly boostFor: number; /** Seconds it cannot move. */ readonly stun: number }
export interface Bubble { readonly x: number; readonly y: number; readonly boost: BoostId }
export interface PearlAt { readonly id: number; readonly x: number; readonly y: number }
export interface Morsel { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; /** Goes up every time it is eaten. */ readonly turn: number }
export interface CrabAt { readonly x: number; /** The seabed under it. */ readonly y: number; readonly mood: CrabMood; readonly turn: number; readonly away: boolean }
export interface FlyerAt extends Morsel { readonly away: boolean }
export interface HunterAt extends Morsel { readonly away: boolean; readonly want: number }

/** What anybody may eat. */
export type Food = 'prey' | 'hunter' | 'crab' | 'flyer';
const FOODS: readonly unknown[] = ['prey', 'hunter', 'crab', 'flyer'] satisfies Food[];
const isFood = (v: unknown): v is Food => FOODS.includes(v);
/** They travel as their place in this list. */
const MOODS: readonly CrabMood[] = ['walk', 'hide', 'run', 'threat', 'pinch', 'rest'];

/** From a player to the host. */
export type ToHost =
  | { readonly k: 'hello'; readonly v: number; readonly name: string; readonly fish: FishId; /** Left out: any. */ readonly color?: number; /** You have the full game. */ readonly full?: boolean; /** The same each time this device comes, so leaving a round gives no new lives. Only the host hears it. */ readonly who?: string }
  | { readonly k: 'color'; readonly color: number }
  | { readonly k: 'fish'; readonly fish: FishId }
  | { readonly k: 'mic'; readonly on: boolean }
  /** You do not want to hear this one. Nobody else notices. */
  | { readonly k: 'mute'; readonly id: number; readonly on: boolean }
  | { readonly k: 'me'; readonly n: number; readonly life: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number; /** Which moment of the host's sea was on your screen. */ readonly seen: number }
  | { readonly k: 'bite'; readonly what: Food | 'friend'; readonly i: number; readonly turn: number }
  /** You dashed with a Cold burst. */
  | { readonly k: 'use' }
  | { readonly k: 'bye' };
/** From the host to everybody. */
export type ToPlayer =
  | { readonly k: 'room'; readonly you: number; readonly phase: Phase; readonly map: string; readonly mode: ModeId; readonly players: readonly PlayerCard[]; readonly round: number; readonly result: readonly { readonly id: number; readonly name: string; readonly points: number; readonly place: number }[] }
  | { readonly k: 'sea'; readonly t: number; readonly left: number; readonly swimmers: readonly Swimmer[]; /** Two halves take turns, so messages stay short: every second one from 0 or from 1. Null: all of them. */ readonly half: 0 | 1 | null; readonly prey: readonly Morsel[]; /** With the first half. */ readonly flyers: readonly FlyerAt[] | null; /** With the second. */ readonly crabs: readonly CrabAt[] | null; readonly hunters: readonly HunterAt[]; readonly pearls: readonly PearlAt[]; readonly bubbles: readonly Bubble[]; /** Who leads and wears the crown. */ readonly crown: number | null; readonly event: { readonly id: EventId; readonly left: number } | null; }
  | { readonly k: 'ate'; readonly by: number; readonly what: Food | 'pearl'; readonly i: number; /** Which life of it. */ readonly turn: number }
  | { readonly k: 'boost'; readonly id: number; readonly boost: BoostId; readonly x: number; readonly y: number }
  /** A Shock skin or a Cold burst went off. `hit` cannot move for a moment. */
  | { readonly k: 'zap'; readonly by: number; readonly boost: 'shock' | 'freeze'; readonly x: number; readonly y: number; readonly hit: readonly number[] }
  /** A small fish bit a bigger one's tail. `helper` is the one who did so just before: together they took a size off it. */
  | { readonly k: 'nip'; readonly id: number; readonly by: number; readonly helper: number | null }
  | { readonly k: 'bitten'; readonly id: number; /** The friend who did it, -1 for a hunter, -2 for nobody: they walked away. */ readonly by: number; readonly x: number; readonly y: number; readonly life: number; readonly lives: number }
  /** A crab pinched somebody: a size smaller, but still there. */
  | { readonly k: 'pinch'; readonly id: number; readonly i: number }
  /** Who is talking right now. */
  | { readonly k: 'talk'; readonly ids: readonly number[] }
  | { readonly k: 'bye'; readonly why: 'left' | 'full' | 'version' | 'removed' };

export const MAX_TO_HOST = 400;
export const MAX_TO_PLAYER = 12_000;
/** More than any map has. */
export const MAX_PREY = 140;
const MAX_HUNTERS = 14;
const MAX_CRABS = 20;
const MAX_FLYERS = 16;
const MAX_BUBBLES = 6;
export const MAX_PEARLS = 8;
const MOST_SECONDS = 60;
/** Farther than any map reaches, in hundredths. */
const FAR = 20_000;
const BIG = 1e9;
const MOST_LIVES = 9;

const pack = (n: number): number => Math.round(n * 100);
const whole = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isFish = (v: unknown): v is FishId => FISHES.some((f) => f.id === v);
export const isPaint = (v: unknown): v is number => whole(v, 0, PAINTS.length - 1);
const isId = (v: unknown): v is number => whole(v, 0, BIG);

/** Whole numbers, exactly `long` of them, none out of range. */
function row(v: unknown, long: number): number[] | undefined {
  return Array.isArray(v) && v.length === long && v.every((n) => whole(n, -BIG, BIG)) ? (v as number[]) : undefined;
}
/** All rows good, or nothing. */
function rows<T>(v: unknown, max: number, long: number, make: (r: number[]) => T | undefined): T[] | undefined {
  if (!Array.isArray(v) || v.length > max) return undefined;
  const out: T[] = [];
  for (const r of v) {
    const ok = row(r, long);
    const made = ok && make(ok);
    if (!made) return undefined;
    out.push(made);
  }
  return out;
}
const isBoost = (v: unknown): v is BoostId => BOOSTS.some((b) => b.id === v);
const isSpot = (x: unknown, y: unknown): boolean => typeof x === 'number' && typeof y === 'number' && near(x * 100, y * 100);
const near = (...ns: number[]): boolean => ns.every((n) => Math.abs(n) <= FAR);
function parse(raw: unknown, max: number): Record<string, unknown> | undefined {
  if (typeof raw !== 'string' || raw.length > max) return undefined;
  try {
    const d: unknown = JSON.parse(raw);
    return typeof d === 'object' && d !== null && !Array.isArray(d) ? (d as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

export function writeToHost(m: ToHost): string {
  return JSON.stringify(m.k === 'me' ? { k: 'me', m: [m.n, m.life, pack(m.x), pack(m.y), pack(m.vx), pack(m.vy), m.dir < 0 ? -1 : 1, Math.round(m.seen)] } : m);
}
export const isDevice = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{8,64}$/.test(v);
export function readToHost(raw: unknown): ToHost | undefined {
  const d = parse(raw, MAX_TO_HOST);
  switch (d?.['k']) {
    case 'hello': {
      const { v, name, fish, color, full, who } = d;
      return whole(v, 0, BIG) && typeof name === 'string' && isFish(fish) ? { k: 'hello', v, name: cleanName(name) || 'Friend', fish, ...(isPaint(color) ? { color } : {}), ...(full === true ? { full } : {}), ...(isDevice(who) ? { who } : {}) } : undefined;
    }
    case 'color': return isPaint(d['color']) ? { k: 'color', color: d['color'] } : undefined;
    case 'fish': return isFish(d['fish']) ? { k: 'fish', fish: d['fish'] } : undefined;
    case 'mic': return typeof d['on'] === 'boolean' ? { k: 'mic', on: d['on'] } : undefined;
    case 'mute': return isId(d['id']) && typeof d['on'] === 'boolean' ? { k: 'mute', id: d['id'], on: d['on'] } : undefined;
    case 'me': {
      const r = row(d['m'], 8);
      if (!r || !near(r[2]!, r[3]!, r[4]!, r[5]!)) return undefined;
      return { k: 'me', n: r[0]!, life: r[1]!, x: r[2]! / 100, y: r[3]! / 100, vx: r[4]! / 100, vy: r[5]! / 100, dir: r[6]! < 0 ? -1 : 1, seen: r[7]! };
    }
    case 'bite': {
      const { what, i, turn } = d;
      return (isFood(what) || what === 'friend') && isId(i) && isId(turn) ? { k: 'bite', what, i, turn } : undefined;
    }
    case 'use': return { k: 'use' };
    case 'bye': return { k: 'bye' };
    default: return undefined;
  }
}

export function writeToPlayer(m: ToPlayer): string {
  if (m.k !== 'sea') return JSON.stringify(m);
  return JSON.stringify({
    k: 'sea', t: Math.round(m.t), l: Math.ceil(m.left),
    s: m.swimmers.map((s) => [s.id, pack(s.x), pack(s.y), pack(s.vx), pack(s.vy), s.dir < 0 ? -1 : 1, s.points, s.safe ? 1 : 0, s.life, s.lives, s.boost ? BOOSTS.findIndex((b) => b.id === s.boost) + 1 : 0, Math.ceil(s.boostFor), Math.ceil(s.stun * 10)]),
    o: m.half, f: m.prey.map((p) => [pack(p.x), pack(p.y), pack(p.vx), pack(p.vy), p.turn]),
    h: m.hunters.map((h) => [pack(h.x), pack(h.y), pack(h.vx), pack(h.vy), h.turn, h.away ? 1 : 0, pack(h.want)]),
    a: m.crabs && m.crabs.map((c) => [pack(c.x), pack(c.y), MOODS.indexOf(c.mood), c.turn, c.away ? 1 : 0]),
    g: m.flyers && m.flyers.map((f) => [pack(f.x), pack(f.y), pack(f.vx), pack(f.vy), f.turn, f.away ? 1 : 0]),
    p: m.pearls.map((p) => [p.id, pack(p.x), pack(p.y)]),
    b: m.bubbles.map((b) => [pack(b.x), pack(b.y), BOOSTS.findIndex((o) => o.id === b.boost)]),
    c: m.crown,
    e: m.event ? [EVENTS.findIndex((o) => o.id === m.event!.id), Math.ceil(m.event.left)] : null,
  });
}

const morsel = (r: number[]): Morsel | undefined => (near(r[0]!, r[1]!, r[2]!, r[3]!) ? { x: r[0]! / 100, y: r[1]! / 100, vx: r[2]! / 100, vy: r[3]! / 100, turn: r[4]! } : undefined);
function readSea(d: Record<string, unknown>): ToPlayer | undefined {
  const { t, l } = d;
  const swimmers = rows(d['s'], MAX_PLAYERS, 13, (r): Swimmer | undefined =>
    near(r[1]!, r[2]!, r[3]!, r[4]!) && r[6]! >= 0 && whole(r[9], 0, MOST_LIVES) && whole(r[10], 0, BOOSTS.length) && whole(r[11], 0, MOST_SECONDS) && whole(r[12], 0, MOST_SECONDS * 10) ? { id: r[0]!, x: r[1]! / 100, y: r[2]! / 100, vx: r[3]! / 100, vy: r[4]! / 100, dir: r[5]! < 0 ? -1 : 1, points: r[6]!, safe: r[7] === 1, life: r[8]!, lives: r[9]!, boost: BOOSTS[r[10]! - 1]?.id ?? null, boostFor: r[11]!, stun: r[12]! / 10 } : undefined);
  const prey = rows(d['f'], MAX_PREY, 5, morsel);
  const half = d['o'];
  const crabs = d['a'] === null ? null : rows(d['a'], MAX_CRABS, 5, (r): CrabAt | undefined => (near(r[0]!, r[1]!) && MOODS[r[2]!] ? { x: r[0]! / 100, y: r[1]! / 100, mood: MOODS[r[2]!]!, turn: r[3]!, away: r[4] === 1 } : undefined));
  const flyers = d['g'] === null ? null : rows(d['g'], MAX_FLYERS, 6, (r): FlyerAt | undefined => {
    const m = morsel(r);
    return m && { ...m, away: r[5] === 1 };
  });
  const hunters = rows(d['h'], MAX_HUNTERS, 7, (r): HunterAt | undefined => {
    const m = morsel(r);
    return m && { ...m, away: r[5] === 1, want: Math.max(0, Math.min(1, r[6]! / 100)) };
  });
  const pearls = rows(d['p'], MAX_PEARLS, 3, (r): PearlAt | undefined => (isId(r[0]) && near(r[1]!, r[2]!) ? { id: r[0], x: r[1]! / 100, y: r[2]! / 100 } : undefined));
  const bubbles = rows(d['b'], MAX_BUBBLES, 3, (r): Bubble | undefined => (near(r[0]!, r[1]!) && BOOSTS[r[2]!] ? { x: r[0]! / 100, y: r[1]! / 100, boost: BOOSTS[r[2]!]!.id } : undefined));
  const crown = d['c'];
  const e = d['e'] === null ? null : row(d['e'], 2);
  if (!swimmers || !prey || crabs === undefined || flyers === undefined || (half !== null && half !== 0 && half !== 1) || !hunters || !pearls || !bubbles || (crown !== null && !isId(crown)) || e === undefined || (e && (!EVENTS[e[0]!] || !whole(e[1], 0, MOST_SECONDS))) || !whole(t, 0, 1e13) || !whole(l, 0, 3600)) return undefined;
  return { k: 'sea', t, left: l, swimmers, half, prey, crabs, flyers, hunters, pearls, bubbles, crown, event: e && { id: EVENTS[e[0]!]!.id, left: e[1]! } };
}
const isName = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && [...v].length <= NAME_LONG && cleanName(v) === v;
function readRoom(d: Record<string, unknown>): ToPlayer | undefined {
  const { you, phase, map, mode, players, round, result } = d;
  if (!isId(you) || !isId(round) || (phase !== 'lobby' && phase !== 'play' && phase !== 'end') || typeof map !== 'string' || !mapOf(map) || !isMode(mode)) return undefined;
  if (!Array.isArray(players) || players.length > MAX_PLAYERS || !Array.isArray(result) || result.length > MAX_PLAYERS) return undefined;
  const cards: PlayerCard[] = [];
  for (const p of players as (Record<string, unknown> | null)[]) {
    if (!p || !isId(p['id']) || !isName(p['name']) || !isFish(p['fish']) || !isPaint(p['color']) || typeof p['mic'] !== 'boolean' || typeof p['full'] !== 'boolean') return undefined;
    cards.push({ id: p['id'], name: p['name'], fish: p['fish'], color: p['color'], mic: p['mic'], full: p['full'] });
  }
  const scores: { id: number; name: string; points: number; place: number }[] = [];
  for (const r of result as (Record<string, unknown> | null)[]) {
    if (!r || !isId(r['id']) || !isName(r['name']) || !isId(r['points']) || !whole(r['place'], 1, MAX_PLAYERS)) return undefined;
    scores.push({ id: r['id'], name: r['name'], points: r['points'], place: r['place'] });
  }
  return { k: 'room', you, phase, map, mode, players: cards, round, result: scores };
}
export function readToPlayer(raw: unknown): ToPlayer | undefined {
  const d = parse(raw, MAX_TO_PLAYER);
  switch (d?.['k']) {
    case 'sea': return readSea(d);
    case 'room': return readRoom(d);
    case 'ate': {
      const { by, what, i, turn } = d;
      return isId(by) && isId(i) && isId(turn) && (isFood(what) || what === 'pearl') ? { k: 'ate', by, what, i, turn } : undefined;
    }
    case 'boost': {
      const { id, boost, x, y } = d;
      return isId(id) && isBoost(boost) && isSpot(x, y) ? { k: 'boost', id, boost, x: x as number, y: y as number } : undefined;
    }
    case 'zap': {
      const { by, boost, x, y, hit } = d;
      return isId(by) && (boost === 'shock' || boost === 'freeze') && isSpot(x, y) && Array.isArray(hit) && hit.length <= MAX_PLAYERS && hit.every(isId) ? { k: 'zap', by, boost, x: x as number, y: y as number, hit } : undefined;
    }
    case 'nip': {
      const { id, by, helper } = d;
      return isId(id) && isId(by) && (helper === null || isId(helper)) ? { k: 'nip', id, by, helper } : undefined;
    }
    case 'bitten': {
      const { id, by, x, y, life, lives } = d;
      return isId(id) && whole(by, -2, BIG) && isId(life) && whole(lives, 0, MOST_LIVES) && typeof x === 'number' && typeof y === 'number' && near(x * 100, y * 100) ? { k: 'bitten', id, by, x, y, life, lives } : undefined;
    }
    case 'pinch': return isId(d['id']) && isId(d['i']) ? { k: 'pinch', id: d['id'], i: d['i'] } : undefined;
    case 'talk': {
      const { ids } = d;
      return Array.isArray(ids) && ids.length <= MAX_PLAYERS && ids.every(isId) ? { k: 'talk', ids } : undefined;
    }
    case 'bye': return { k: 'bye', why: d['why'] === 'full' || d['why'] === 'version' || d['why'] === 'removed' ? d['why'] : 'left' };
    default: return undefined;
  }
}
