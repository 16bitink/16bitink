/**
 * What the screens tell each other. Everything that arrives is checked here first: it comes from another
 * person's browser and may hold anything. Positions travel as whole hundredths to keep messages short.
 */
import type { CrabMood } from '../logic/crab';
import type { FishId } from '../logic/evolve';
import { EEL_MOODS } from '../logic/eel';
import { SKILLS } from '../coop/skills';
import { TONES } from '../coop/wall';
import type { GiantAt } from '../coop/giant';
import { FLOWER_MOODS, QUARRY_MOODS } from '../coop/quarry';
import { BOSS_MOODS, ROUNDS, type BossAt } from '../coop/boss';
import type { TeamNews, TeamView } from '../coop/team';
import { cleanName, FISHES, MAX_PLAYERS, NAME_LONG, PAINTS } from './rules';
import { mapOf } from './maps';
import { BOOSTS, type BoostId } from './boosts';
import { EVENTS, type EventId } from './events';
import { isMode, type ModeId } from './modes';

export type Phase = 'lobby' | 'play' | 'end';
export interface PlayerCard { readonly id: number; readonly name: string; readonly fish: FishId; /** Which of the paints. Nobody else in the room has it. */ readonly color: number; /** Their microphone is on. */ readonly mic: boolean; /** They have the full game, which opens every map for the room. */ readonly full: boolean; /** The number of the last level for friends it has finished. */ readonly coop: number; /** In a level of its own right now: rounds go on without it. */ readonly away?: boolean; /** Wants the round to start. */ readonly ready?: boolean }
/** How a level for friends ended. */
export interface TeamEnd { readonly won: boolean; readonly seconds: number; /** Hidden pearls the team found. */ readonly pearls: readonly number[] }
export interface Swimmer { readonly id: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number; readonly points: number; readonly safe: boolean; /** Goes up with every return after a bite. */ readonly life: number; /** 0: out of this round, and only watching. */ readonly lives: number; /** The power-up it has, and for how many seconds. */ readonly boost: BoostId | null; readonly boostFor: number; /** Seconds it cannot move. */ readonly stun: number; /** Seconds left in a bubble that a friend can pop. */ readonly trap: number; /** Seconds left of being tiny. */ readonly tiny: number }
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
  | { readonly k: 'hello'; readonly v: number; readonly name: string; readonly fish: FishId; /** Left out: any. */ readonly color?: number; /** You have the full game. */ readonly full?: boolean; /** The last level for friends you have finished. */ readonly coop?: number; /** The same each time this device comes, so leaving a round gives no new lives. Only the host hears it. */ readonly who?: string }
  | { readonly k: 'color'; readonly color: number }
  | { readonly k: 'fish'; readonly fish: FishId }
  | { readonly k: 'name'; readonly name: string }
  | { readonly k: 'mic'; readonly on: boolean }
  /** You play a level alone, and the room stays open. Or you are back. */
  | { readonly k: 'away'; readonly on: boolean }
  /** You want the round to start, on the map your screen shows. Or not yet. */
  | { readonly k: 'ready'; readonly on: boolean; readonly map: string }
  /** You do not want to hear this one. Nobody else notices. */
  | { readonly k: 'mute'; readonly id: number; readonly on: boolean }
  | { readonly k: 'me'; readonly n: number; readonly life: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number; /** Which moment of the host's sea was on your screen. */ readonly seen: number }
  | { readonly k: 'bite'; readonly what: Food | 'friend'; readonly i: number; readonly turn: number }
  /** You dashed with a Cold burst. */
  | { readonly k: 'use' }
  | { readonly k: 'bye' };
/** From the host to everybody. */
export type ToPlayer =
  | { readonly k: 'room'; readonly you: number; readonly phase: Phase; readonly map: string; /** What is played after this round. Before one: the same as `map`. */ readonly next: string; readonly mode: ModeId; readonly players: readonly PlayerCard[]; readonly round: number; readonly result: readonly { readonly id: number; readonly name: string; readonly points: number; readonly place: number }[]; readonly end: TeamEnd | null }
  | { readonly k: 'sea'; readonly t: number; readonly left: number; readonly swimmers: readonly Swimmer[]; /** Two halves take turns, so messages stay short: every second one from 0 or from 1. Null: all of them. */ readonly half: 0 | 1 | null; readonly prey: readonly Morsel[]; /** With the first half. */ readonly flyers: readonly FlyerAt[] | null; /** With the second. */ readonly crabs: readonly CrabAt[] | null; readonly hunters: readonly HunterAt[]; readonly pearls: readonly PearlAt[]; readonly bubbles: readonly Bubble[]; /** Who leads and wears the crown. */ readonly crown: number | null; readonly event: { readonly id: EventId; readonly left: number } | null; /** What a team has done so far. */ readonly team: TeamView | null }
  | TeamNews
  | { readonly k: 'ate'; readonly by: number; readonly what: Food | 'pearl'; readonly i: number; /** Which life of it. */ readonly turn: number }
  | { readonly k: 'boost'; readonly id: number; readonly boost: BoostId; readonly x: number; readonly y: number }
  /** A Shock skin or a Cold burst went off. `hit` cannot move for a moment. */
  | { readonly k: 'zap'; readonly by: number; readonly boost: 'shock' | 'freeze'; readonly x: number; readonly y: number; readonly hit: readonly number[] }
  /** A small fish bit a bigger one's tail. `helper` is the one who did so just before: together they took a size off it. */
  | { readonly k: 'nip'; readonly id: number; readonly by: number; readonly helper: number | null }
  | { readonly k: 'bitten'; readonly id: number; /** The friend who did it, -1 for a hunter, -2 for nobody: they walked away. */ readonly by: number; readonly x: number; readonly y: number; readonly life: number; readonly lives: number }
  /** A crab pinched somebody: a size smaller, but still there. */
  | { readonly k: 'pinch'; readonly id: number; readonly i: number }
  /** Hunter `id` ate small fish `i`. */
  | { readonly k: 'gulp'; readonly id: number; readonly i: number; readonly turn: number }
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
/** More than any level for friends has of one kind, and more levels than there are. */
const MOST_THINGS = 12;
const MOST_LEVELS = 99;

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
      const { v, name, fish, color, full, who, coop } = d;
      return whole(v, 0, BIG) && typeof name === 'string' && isFish(fish) ? { k: 'hello', v, name: cleanName(name) || 'Friend', fish, ...(isPaint(color) ? { color } : {}), ...(full === true ? { full } : {}), ...(whole(coop, 0, MOST_LEVELS) ? { coop } : {}), ...(isDevice(who) ? { who } : {}) } : undefined;
    }
    case 'color': return isPaint(d['color']) ? { k: 'color', color: d['color'] } : undefined;
    case 'fish': return isFish(d['fish']) ? { k: 'fish', fish: d['fish'] } : undefined;
    case 'name': return typeof d['name'] === 'string' && cleanName(d['name']) ? { k: 'name', name: cleanName(d['name']) } : undefined;
    case 'away': return typeof d['on'] === 'boolean' ? { k: 'away', on: d['on'] } : undefined;
    case 'ready': return typeof d['on'] === 'boolean' && typeof d['map'] === 'string' && mapOf(d['map']) ? { k: 'ready', on: d['on'], map: d['map'] } : undefined;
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
    s: m.swimmers.map((s) => [s.id, pack(s.x), pack(s.y), pack(s.vx), pack(s.vy), s.dir < 0 ? -1 : 1, s.points, s.safe ? 1 : 0, s.life, s.lives, s.boost ? BOOSTS.findIndex((b) => b.id === s.boost) + 1 : 0, Math.ceil(s.boostFor), Math.ceil(s.stun * 10), Math.ceil(s.trap), Math.ceil(s.tiny)]),
    o: m.half, f: m.prey.map((p) => [pack(p.x), pack(p.y), pack(p.vx), pack(p.vy), p.turn]),
    h: m.hunters.map((h) => [pack(h.x), pack(h.y), pack(h.vx), pack(h.vy), h.turn, h.away ? 1 : 0, pack(h.want)]),
    a: m.crabs && m.crabs.map((c) => [pack(c.x), pack(c.y), MOODS.indexOf(c.mood), c.turn, c.away ? 1 : 0]),
    g: m.flyers && m.flyers.map((f) => [pack(f.x), pack(f.y), pack(f.vx), pack(f.vy), f.turn, f.away ? 1 : 0]),
    p: m.pearls.map((p) => [p.id, pack(p.x), pack(p.y)]),
    b: m.bubbles.map((b) => [pack(b.x), pack(b.y), BOOSTS.findIndex((o) => o.id === b.boost)]),
    c: m.crown,
    w: m.team && writeTeam(m.team),
    e: m.event ? [EVENTS.findIndex((o) => o.id === m.event!.id), Math.ceil(m.event.left)] : null,
  });
}

const morsel = (r: number[]): Morsel | undefined => (near(r[0]!, r[1]!, r[2]!, r[3]!) ? { x: r[0]! / 100, y: r[1]! / 100, vx: r[2]! / 100, vy: r[3]! / 100, turn: r[4]! } : undefined);
const bits = (all: readonly boolean[]): number[] => all.map(Number);
const writeTeam = (v: TeamView): unknown[] => [v.foods.map((f) => [f.id, pack(f.food)]), bits(v.plates), v.gates.map(pack), bits(v.broken), bits(v.keys), bits(v.pearls), bits(v.shrinkers), v.open ? 1 : 0, v.inside, v.giant && [pack(v.giant.x), pack(v.giant.y), pack(v.giant.vx), pack(v.giant.vy), v.giant.dir, v.giant.facing, pack(v.giant.want), v.giant.after ?? -1], v.skills.map((s) => [s.id, SKILLS.findIndex((o) => o.id === s.skill)]), bits(v.gifts), v.loads.map((l) => [l.by ?? -1, pack(l.x), pack(l.y)]), v.puzzles.map((p) => [pack(p.at), ...p.order]), v.fry.map((f) => [pack(f.x), pack(f.y), pack(f.vx), pack(f.vy), Number(f.home)]), v.boss && [BOSS_MOODS.indexOf(v.boss.mood), v.boss.round, pack(v.boss.lit), Math.ceil(Math.max(0, v.boss.left)), v.boss.tries, v.boss.hits], v.seeds.map((s) => [pack(s.x), pack(s.y), s.hands]), bits(v.blows), v.eels.map((m) => EEL_MOODS.indexOf(m)), v.huddle && v.huddle.mates.map((m) => [m.id, pack(m.chill), Number(m.close)]), v.hunt && v.hunt.map((b) => [b.left > 0 ? Math.max(1, pack(b.left)) : 0, Number(b.soft), b.after ?? -1]), v.quarry && [v.quarry.all.map((q) => [pack(q.x), pack(q.y), pack(q.vx), pack(q.vy), QUARRY_MOODS.indexOf(q.mood), pack(q.share)]), v.quarry.flowers.map((m) => FLOWER_MOODS.indexOf(m))]];
function readQuarry(v: unknown): TeamView['quarry'] | undefined {
  if (v === null) return null;
  if (!Array.isArray(v) || v.length !== 2) return undefined;
  const all = rows(v[0], MOST_THINGS, 6, ([x, y, vx, vy, mood, share]) => (near(x!, y!, vx!, vy!) && QUARRY_MOODS[mood!] && whole(share, 0, 100) ? { x: x! / 100, y: y! / 100, vx: vx! / 100, vy: vy! / 100, mood: QUARRY_MOODS[mood!]!, share: share / 100 } : undefined));
  const flowers = rows((Array.isArray(v[1]) ? v[1] : [null]).map((n: unknown) => [n]), MOST_THINGS, 1, ([mood]) => (FLOWER_MOODS[mood!] ? { mood: FLOWER_MOODS[mood!]! } : undefined));
  return all && flowers && { all, flowers: flowers.map((o) => o.mood) };
}
function readHuddle(v: unknown): TeamView['huddle'] | undefined {
  if (v === null) return null;
  const mates = rows(v, MAX_PLAYERS, 3, ([id, chill, close]) => (isId(id) && whole(chill, 0, 100) ? { id, chill: chill / 100, close: close === 1 } : undefined));
  return mates && { mates };
}
function readHunt(v: unknown): TeamView['hunt'] | undefined {
  return v === null ? null : rows(v, MAX_HUNTERS + 1, 3, ([left, soft, after]) => (whole(left, 0, 100) ? { left: left / 100, soft: soft === 1, after: after! < 0 ? null : after! } : undefined));
}
function readTeam(v: unknown): TeamView | undefined {
  if (!Array.isArray(v) || v.length !== 22) return undefined;
  const few = (l: unknown, most: number): l is number[] => Array.isArray(l) && l.length <= MOST_THINGS && l.every((n) => whole(n, 0, most));
  const [eaten, plates, gates, broken, keys, pearls, shrinkers, open, inside, g, has, gifts, moved, done, little, b, heavy, blows, eels, warm, beasts, game] = v as unknown[];
  if (!few(plates, 1) || !few(gates, 100) || !few(broken, 1) || !few(keys, 1) || !few(pearls, 1) || !few(shrinkers, 1) || !few(gifts, 1) || !few(blows, 1) || !few(eels, EEL_MOODS.length - 1) || !whole(inside, 0, MAX_PLAYERS)) return undefined;
  const foods = rows(eaten, MAX_PLAYERS, 2, ([id, food]) => (isId(id) && whole(food, 0, 1e5) ? { id, food: food / 100 } : undefined));
  const skills = rows(has, MAX_PLAYERS, 2, ([id, i]) => (isId(id) && SKILLS[i!] ? { id, skill: SKILLS[i!]!.id } : undefined));
  const loads = rows(moved, MOST_THINGS, 3, ([by, x, y]) => (near(x!, y!) ? { by: by! < 0 ? null : by!, x: x! / 100, y: y! / 100 } : undefined));
  const fry = rows(little, MOST_THINGS, 5, ([x, y, vx, vy, home]) => (near(x!, y!, vx!, vy!) ? { x: x! / 100, y: y! / 100, vx: vx! / 100, vy: vy! / 100, home: home === 1 } : undefined));
  const seeds = rows(heavy, MOST_THINGS, 3, ([x, y, hands]) => (near(x!, y!) && whole(hands, 0, MAX_PLAYERS) ? { x: x! / 100, y: y! / 100, hands: hands! } : undefined));
  if (!foods || !skills || !loads || !fry || !seeds || !Array.isArray(done) || done.length > MOST_THINGS || !done.every((p) => few(p, BIG) && p.length > 0)) return undefined;
  const puzzles = (done as number[][]).map(([at, ...order]) => ({ at: at! / 100, order }));
  if (puzzles.some((p) => p.order.some((i) => i >= TONES.length))) return undefined;
  const on = (l: readonly number[]): boolean[] => l.map((n) => n === 1);
  const r = g === null ? null : row(g, 8);
  if (r === undefined || (r && (!near(r[0]!, r[1]!, r[2]!, r[3]!) || !whole(r[6], 0, 100)))) return undefined;
  const giant: GiantAt | null = r && { x: r[0]! / 100, y: r[1]! / 100, vx: r[2]! / 100, vy: r[3]! / 100, dir: r[4]! < 0 ? -1 : 1, facing: r[5]! < 0 ? -1 : 1, want: r[6]! / 100, after: r[7]! < 0 ? null : r[7]! };
  const o = b === null ? null : row(b, 6);
  if (o === undefined || (o && (!BOSS_MOODS[o[0]!] || !whole(o[1], 0, ROUNDS) || !whole(o[2], 0, 100) || !whole(o[3], 0, MOST_SECONDS) || !isId(o[4]) || !whole(o[5], 0, 9)))) return undefined;
  const boss: BossAt | null = o && { mood: BOSS_MOODS[o[0]!]!, round: o[1]!, lit: o[2]! / 100, left: o[3]!, tries: o[4]!, hits: o[5]! };
  const huddle = readHuddle(warm);
  const hunt = readHunt(beasts);
  const quarry = readQuarry(game);
  if (huddle === undefined || hunt === undefined || quarry === undefined) return undefined;
  return { huddle, hunt, quarry, foods, plates: on(plates), gates: gates.map((n) => n / 100), broken: on(broken), keys: on(keys), loads, puzzles, fry, seeds, blows: on(blows), eels: eels.map((i) => EEL_MOODS[i]!), pearls: on(pearls), shrinkers: on(shrinkers), skills, gifts: on(gifts), open: open === 1, inside, giant, boss };
}
function readEnd(v: unknown): TeamEnd | null | undefined {
  if (v === null) return null;
  const { won, seconds, pearls } = (typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return typeof won === 'boolean' && whole(seconds, 0, 1e6) && Array.isArray(pearls) && pearls.length <= MOST_THINGS && pearls.every((n) => whole(n, 0, MOST_THINGS)) ? { won, seconds, pearls: pearls as number[] } : undefined;
}
function readSea(d: Record<string, unknown>): ToPlayer | undefined {
  const { t, l } = d;
  const swimmers = rows(d['s'], MAX_PLAYERS, 15, (r): Swimmer | undefined =>
    near(r[1]!, r[2]!, r[3]!, r[4]!) && r[6]! >= 0 && whole(r[9], 0, MOST_LIVES) && whole(r[10], 0, BOOSTS.length) && whole(r[11], 0, MOST_SECONDS) && whole(r[12], 0, MOST_SECONDS * 10) && whole(r[13], 0, MOST_SECONDS) && whole(r[14], 0, MOST_SECONDS) ? { id: r[0]!, x: r[1]! / 100, y: r[2]! / 100, vx: r[3]! / 100, vy: r[4]! / 100, dir: r[5]! < 0 ? -1 : 1, points: r[6]!, safe: r[7] === 1, life: r[8]!, lives: r[9]!, boost: BOOSTS[r[10]! - 1]?.id ?? null, boostFor: r[11]!, stun: r[12]! / 10, trap: r[13]!, tiny: r[14]! } : undefined);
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
  const team = d['w'] === null ? null : readTeam(d['w']);
  if (team === undefined || !swimmers || !prey || crabs === undefined || flyers === undefined || (half !== null && half !== 0 && half !== 1) || !hunters || !pearls || !bubbles || (crown !== null && !isId(crown)) || e === undefined || (e && (!EVENTS[e[0]!] || !whole(e[1], 0, MOST_SECONDS))) || !whole(t, 0, 1e13) || !whole(l, 0, 3600)) return undefined;
  return { k: 'sea', t, left: l, swimmers, half, prey, crabs, flyers, hunters, pearls, bubbles, crown, event: e && { id: EVENTS[e[0]!]!.id, left: e[1]! }, team };
}
const isName = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && [...v].length <= NAME_LONG && cleanName(v) === v;
function readRoom(d: Record<string, unknown>): ToPlayer | undefined {
  const { you, phase, map, next, mode, players, round, result } = d;
  const end = readEnd(d['end']);
  if (end === undefined) return undefined;
  if (!isId(you) || !isId(round) || (phase !== 'lobby' && phase !== 'play' && phase !== 'end') || typeof map !== 'string' || !mapOf(map) || typeof next !== 'string' || !mapOf(next) || !isMode(mode)) return undefined;
  if (!Array.isArray(players) || players.length > MAX_PLAYERS || !Array.isArray(result) || result.length > MAX_PLAYERS) return undefined;
  const cards: PlayerCard[] = [];
  for (const p of players as (Record<string, unknown> | null)[]) {
    if (!p || !isId(p['id']) || !isName(p['name']) || !isFish(p['fish']) || !isPaint(p['color']) || typeof p['mic'] !== 'boolean' || typeof p['full'] !== 'boolean' || !whole(p['coop'], 0, MOST_LEVELS)) return undefined;
    cards.push({ id: p['id'], name: p['name'], fish: p['fish'], color: p['color'], mic: p['mic'], full: p['full'], coop: p['coop'], ...(p['away'] === true ? { away: true } : {}), ...(p['ready'] === true ? { ready: true } : {}) });
  }
  const scores: { id: number; name: string; points: number; place: number }[] = [];
  for (const r of result as (Record<string, unknown> | null)[]) {
    if (!r || !isId(r['id']) || !isName(r['name']) || !isId(r['points']) || !whole(r['place'], 1, MAX_PLAYERS)) return undefined;
    scores.push({ id: r['id'], name: r['name'], points: r['points'], place: r['place'] });
  }
  return { k: 'room', you, phase, map, next, mode, players: cards, round, result: scores, end };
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
    case 'trap':
    case 'back': {
      const { id, x, y, life } = d;
      return isId(id) && isId(life) && isSpot(x, y) ? { k: d['k'], id, x: x as number, y: y as number, life } : undefined;
    }
    case 'free': return isId(d['id']) && (d['by'] === null || isId(d['by'])) ? { k: 'free', id: d['id'], by: d['by'] } : undefined;
    case 'tiny': return isId(d['id']) && typeof d['on'] === 'boolean' ? { k: 'tiny', id: d['id'], on: d['on'] } : undefined;
    case 'gulp': return isId(d['id']) && isId(d['i']) && isId(d['turn']) ? { k: 'gulp', id: d['id'], i: d['i'], turn: d['turn'] } : undefined;
    case 'pinch': return isId(d['id']) && isId(d['i']) ? { k: 'pinch', id: d['id'], i: d['i'] } : undefined;
    case 'talk': {
      const { ids } = d;
      return Array.isArray(ids) && ids.length <= MAX_PLAYERS && ids.every(isId) ? { k: 'talk', ids } : undefined;
    }
    case 'bye': return { k: 'bye', why: d['why'] === 'full' || d['why'] === 'version' || d['why'] === 'removed' ? d['why'] : 'left' };
    default: return undefined;
  }
}
