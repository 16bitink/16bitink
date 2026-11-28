/**
 * Deadlocks (round 10, the rebalance's lost bots): plays years of a city with a bot, looking every second, and
 * reports any junction nobody has driven through for too long while cars wait at it, and any car on the road that
 * has not moved from one place for too long (a taxi standing on a ring exit, a roundabout locked full).
 */
import type { CityView } from '../src/sim/types';
import type { Bot } from '../src/city/bots/tools';
import type { CarStore } from '../src/sim/store';
import { LANE_T, type Track } from '../src/sim/track';
import { CELL } from '../src/sim/constants';

/** The same moments in a day the bots act at (src/city/bots/play.ts); looked at every LOOK s. */
const NOON = 45, EVENING = 100, LOOK = 1;
/** A car waits at a junction: the first of its lane, within this of its line, standing. */
const AT_LINE = 14, STILL_V = 1, STILL_PX = 2;

export interface Lock { readonly what: 'junction' | 'car'; readonly where: string; readonly year: number; readonly season: number; readonly clock: number; readonly seconds: number; readonly who: string }
export interface LockLimits { readonly junction: number; readonly car: number; /** More about a car (debugging): its uid in, a few words out. */ readonly who?: (city: CityView, uid: number) => string }

interface Seen { key: string; s: number; t: number }
interface Watch { readonly who?: LockLimits['who']; readonly cars: Map<number, Seen>; readonly through: Map<number, number>; readonly waiting: Map<number, Track>; readonly locks: Lock[]; readonly reported: Set<string> }

const cellOf = (t: Track, s: number): string => {
  const k = Math.max(0, Math.min(t.n - 1, Math.round(s * t.inv)));
  return `(${Math.floor(t.xs[k]! / CELL)},${Math.floor(t.ys[k]! / CELL)})`;
};

/** The junction a standing car waits to enter (-1: none). */
function waitsAt(c: CarStore, i: number): number {
  const t = c.track[i]!;
  if (t.kind !== LANE_T || c.ahead[i]! >= 0 || c.granted[i] || c.state[i]! >= 2 || c.v[i]! > STILL_V) return -1;
  if (t.len - c.s[i]! - c.half[i]! > AT_LINE) return -1;
  return c.opt[i]?.conn[t.lane]?.node ?? -1;
}

function lock(w: Watch, city: CityView, what: Lock['what'], where: string, seconds: number, who: string): void {
  const id = `${what}${where}${city.year}${city.season}`;
  if (w.reported.has(id)) return;
  w.reported.add(id);
  w.locks.push({ what, where, year: city.year, season: city.season, clock: city.clock, seconds, who });
}

/** Junctions: a car moving on any of its tracks counts as through; cars standing at its lines count as waiting. */
function lookJunctions(w: Watch, city: CityView, c: CarStore, limit: number): void {
  const now = city.clock;
  const waiting = new Map<number, number[]>();
  for (let i = 0; i < c.count; i++) {
    const t = c.track[i];
    if (!c.alive[i] || !t) continue;
    // A car playing a turn round on the junction's track stands in the sim (its drawn car turns): it is going through.
    if (t.kind !== LANE_T && t.node >= 0 && (c.v[i]! > STILL_V || c.play[i])) w.through.set(t.node, now);
    const n = waitsAt(c, i);
    if (n >= 0) { waiting.set(n, [...(waiting.get(n) ?? []), i]); w.waiting.set(n, t); }
  }
  for (const [n, cars] of waiting) {
    const last = w.through.get(n);
    if (last === undefined || last > now) { w.through.set(n, now); continue; }
    if (now - last <= limit) continue;
    const t = c.track[cars[0]!]!;
    lock(w, city, 'junction', cellOf(t, t.len), now - last, cars.map((i) => `${c.uid[i]}@${c.track[i]!.key}`).join(' '));
  }
}

/** Cars: one that has not moved STILL_PX along the same track for too long. */
function lookCars(w: Watch, city: CityView, c: CarStore, limit: number): void {
  const now = city.clock;
  const alive = new Set<number>();
  for (let i = 0; i < c.count; i++) {
    const t = c.track[i];
    if (!c.alive[i] || !t) continue;
    const uid = c.uid[i]!;
    alive.add(uid);
    const was = w.cars.get(uid);
    if (!was || was.key !== t.key || Math.abs(was.s - c.s[i]!) > STILL_PX || was.t > now) { w.cars.set(uid, { key: t.key, s: c.s[i]!, t: now }); continue; }
    if (now - was.t > limit) lock(w, city, 'car', cellOf(t, c.s[i]!), now - was.t, `${uid} kind${c.kind[i]} st${c.state[i]} ${t.key} s${c.s[i]!.toFixed(0)} until${c.until[i]!.toFixed(0)}${w.who?.(city, uid) ?? ''}`);
  }
  for (const u of [...w.cars.keys()]) if (!alive.has(u)) w.cars.delete(u);
}

function playDay(w: Watch, city: CityView, bot: Bot, limits: LockLimits): void {
  const c = city.cars as unknown as CarStore;
  bot.act(city, 'dawn', 0);
  let noon = false, evening = false;
  while (city.phase === 'day') {
    city.advance(LOOK);
    if (!noon && city.phase === 'day' && city.clock >= NOON) { noon = true; bot.act(city, 'noon', 0); }
    if (!evening && city.phase === 'day' && city.clock >= EVENING) { evening = true; bot.act(city, 'evening', 0); }
    lookJunctions(w, city, c, limits.junction);
    lookCars(w, city, c, limits.car);
  }
}

/** Plays `years` years with `bot` (stopping if the city is lost) and lists every lock seen. */
export function locksIn(city: CityView, bot: Bot, years: number, limits: LockLimits = { junction: 60, car: 90 }): Lock[] {
  const w: Watch = { who: limits.who, cars: new Map(), through: new Map(), waiting: new Map(), locks: [], reported: new Set() };
  const last = city.year + years - 1;
  while (city.year <= last && city.phase !== 'replaced' && city.phase !== 'cityDone') {
    if (city.phase === 'yearStart') { bot.act(city, 'yearStart', 0); city.apply({ t: 'next' }); continue; }
    if (city.phase === 'day') { playDay(w, city, bot, limits); w.cars.clear(); w.through.clear(); continue; }
    if (city.phase === 'yearEnd') { bot.act(city, 'yearEnd', 0); city.apply({ t: 'next' }); continue; }
    bot.act(city, 'review', 0);
    city.apply({ t: 'next' });
  }
  return w.locks;
}

export const describeLock = (l: Lock): string =>
  `Y${l.year} S${l.season} t${l.clock.toFixed(0)} ${l.what} ${l.where} ${l.seconds.toFixed(0)} s: ${l.who}`;
