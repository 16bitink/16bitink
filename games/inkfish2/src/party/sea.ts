/** The sea that all friends share. It runs only on the host's device, and has the last word on who ate what. No graphics and no network here. */
import { makeField, type Field } from '../levels/field';
import { pushFishOut, pushOut } from '../levels/push';
import { lean, spread } from './crowd';
import type { HunterAt, Morsel, Swimmer, ToPlayer } from './messages';
import type { MapSize, PartyMap } from './maps';
import { canBite, FREEZES, middleOf, modeOf, warmAt, type Mode } from './modes';
import { afterBite, ASLEEP, bites, HUNTER_BACK, HUNTER_SIZE, HUNTER_WORTH, partySize, PEARL_EVERY, PEARL_WORTH, preyWorth, ROUND, SAFE } from './rules';

const SCHOOLS: Readonly<Record<MapSize, readonly [tiny: number, middle: number, big: number]>> = { small: [16, 8, 5], medium: [22, 11, 7], large: [28, 13, 9] };
/** Sizes of the small fish: many tiny ones, some for size 2, a few for size 3 and up. Every screen knows them, so they are never sent. */
export function preySizes(size: MapSize): readonly number[] {
  const [tiny, middle, big] = SCHOOLS[size];
  return [...Array.from({ length: tiny }, (_, i) => 0.18 + (i % 8) * 0.022), ...Array.from({ length: middle }, (_, i) => 0.38 + (i % 4) * 0.035), ...Array.from({ length: big }, (_, i) => 0.52 + (i % 5) * 0.035)];
}
/** News is always a little old, so the host is generous about distance. */
const SLACK = 3.2;
const SIGHT = 7;
const RANGE = 9;
const PEARL_REACH = 0.8;
/** Small fish never appear this close to a player. */
const APART = 6;
/** A bite from behind still counts when the other turned round this long ago, in seconds: news travels slowly. */
const TURNED = 0.4;
/** In a round you can lose, somebody who walked away does not keep the others waiting longer than this. */
const WALKED_AWAY = 15;
/** Pictures may still be loading before the first word. */
const LOADING = 45;
/** Who comes in later than this watches until the next round. */
const TOO_LATE = 25;
/** A moment to see the last bite. */
const LAST_LOOK = 2.5;
/** Who took a life, when it was not a friend. */
export const BY_HUNTER = -1;
export const BY_COLD = -2;
const NO_FISH = { x: 0, y: 0, vx: 0, vy: 0 } as const;

type Loose<T> = { -readonly [K in keyof T]: T[K] };
interface Player extends Loose<Swimmer> { rest: number; quiet: number; seq: number; cold: number; /** Seconds since it last turned round. */ turned: number; /** When it was out of the round. */ outAt: number }
interface Small extends Loose<Morsel> { readonly size: number; dir: number; speed: number; bob: number }
interface Hunter extends Loose<HunterAt> { readonly home: { readonly x: number; readonly y: number }; dir: number; back: number; shut: number }
type News = Extract<ToPlayer, { k: 'ate' | 'bitten' }>;

export interface Sea {
  readonly field: Field;
  /** `atMost`: the lives somebody had who left this round and comes back. */
  join(id: number, atMost?: number): void;
  /** Says how many lives were left. */
  leave(id: number): number | undefined;
  /** Where a player's own device says it is. */
  moved(id: number, m: { readonly n: number; readonly life: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number }): void;
  /** A player says it bit something. Nothing happens if that cannot be true. */
  claim(id: number, what: 'prey' | 'hunter' | 'friend', i: number, turn: number): void;
  step(dt: number): void;
  /** What happened since the last call. */
  news(): readonly News[];
  view(t: number): Extract<ToPlayer, { k: 'sea' }>;
  /** Best first. A tie shares a place. */
  scores(): readonly { readonly id: number; readonly points: number; readonly place: number }[];
  readonly left: number;
  hurry(seconds: number): void;
  /** Jumps ahead in the round. For the bots in dev/. */
  skip(seconds: number): void;
}

/** `firstLife` differs from round to round, so what was sent in the last one cannot count in this one. */
export function makeSea(map: PartyMap, random: () => number = Math.random, firstLife = 0, mode: Mode = modeOf('feast')): Sea {
  const field = makeField(map);
  const { left: west, right: east, bottom } = map.world;
  const players = new Map<number, Player>();
  let told: News[] = [];
  let left = ROUND;
  let time = 0;
  let most = 0;
  let ending = LAST_LOOK;
  const middle = middleOf(map);
  /** How far from the middle things may be put. */
  const reach = (): number => (warmAt(mode, map, time + 8) ?? (east - west) / 2) - 3;
  const alive = (): Player[] => [...players.values()].filter((p) => p.lives > 0);
  let pearl: { x: number; y: number } | null = null;
  let pearlIn = PEARL_EVERY / 2;
  const between = (a: number, b: number): number => a + random() * (b - a);
  const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
  const room = (x: number, y: number): number => (y > map.surface - 0.8 ? -1 : field.solid(x, y));

  /** Open water, away from every player if there is any. */
  function openSpot(r: number): { x: number; y: number } {
    let found: { x: number; y: number } | undefined;
    for (let i = 0; i < 90; i++) {
      const spot = { x: between(middle - reach(), middle + reach()), y: between(bottom + 2, map.surface - 1) };
      if (room(spot.x, spot.y) < r) continue;
      found = spot;
      if (alive().every((p) => Math.hypot(p.x - spot.x, p.y - spot.y) > APART)) break;
    }
    return found ?? { x: map.start[0], y: map.start[1] };
  }
  const place = (f: Small): void => {
    Object.assign(f, openSpot(0.6 + f.size));
    f.dir = random() < 0.5 ? -1 : 1;
    f.speed = between(0.9, 1.9);
    f.turn++;
  };
  const prey = preySizes(map.size).map((size): Small => ({ ...NO_FISH, size, dir: 1, speed: 1, bob: random() * 6, turn: 0 }));
  const hunters = map.predators.map(({ x, y }, i): Hunter => ({ ...NO_FISH, x, y, home: { x, y }, dir: i % 2 ? 1 : -1, turn: 0, away: false, want: 0, back: 0, shut: 0 }));
  for (const f of prey) place(f);

  /** The home farthest from every fish that could bite you. */
  function homeFor(id: number): { x: number; y: number } {
    const others = [...alive().filter((p) => p.id !== id), ...hunters.filter((h) => !h.away)];
    const gap = ([x, y]: readonly [number, number]): number => Math.min(60, ...others.map((o) => Math.hypot(o.x - x, o.y - y)));
    const warm = map.homes.filter(([x]) => Math.abs(x - middle) <= reach() + 1);
    const [x, y] = (warm.length ? warm : map.homes).reduce((best, h) => (gap(h) > gap(best) ? h : best));
    return { x, y };
  }
  const canBeBitten = (p: Player): boolean => p.lives > 0 && p.rest <= 0 && p.quiet < ASLEEP && p.y < map.surface + 0.2;
  function sendHome(p: Player, by: number): void {
    p.points = afterBite(p.points);
    p.life++;
    p.rest = SAFE;
    p.safe = true;
    p.cold = 0;
    // Hunters only cost you a size: friends and the cold decide who stays.
    if (mode.lives && by !== BY_HUNTER && --p.lives <= 0) p.outAt = time;
    Object.assign(p, homeFor(p.id), { vx: 0, vy: 0 });
    told.push({ k: 'bitten', id: p.id, by, x: p.x, y: p.y, life: p.life, lives: p.lives });
  }

  function drift(f: Small, dt: number): void {
    const out = f.x - middle;
    // Small fish swim ahead of the cold.
    if (Math.abs(out) > (warmAt(mode, map, time) ?? Infinity) - 1) f.dir = -Math.sign(out);
    f.vx = f.dir * f.speed;
    f.vy = Math.sin(time * 0.8 + f.bob) * 0.5;
    if (field.solid(f.x + f.dir * (0.9 + f.size), f.y) < 0.25) f.dir *= -1;
    f.x += f.vx * dt;
    f.y = Math.min(map.surface - 0.6 - f.size, f.y + f.vy * dt);
    pushOut(field.solid, f, 0, 0, 0.2 + f.size * 0.7);
  }
  const sees = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => {
    for (let i = 1; i < 6; i++) if (field.solid(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6) < 0.1) return false;
    return true;
  };
  function hunt(h: Hunter, dt: number): void {
    if (h.away) {
      if ((h.back -= dt) > 0) return;
      h.away = false;
      Object.assign(h, h.home);
    }
    h.shut = Math.max(0, h.shut - dt);
    const mouth = { x: h.x + h.dir * HUNTER_SIZE * 1.75, y: h.y };
    const meals = h.shut > 0 ? [] : [...players.values()].filter((p) => canBeBitten(p) && bites(HUNTER_SIZE, partySize(p.points)));
    const gapTo = (p: Player): number => Math.hypot(p.x - mouth.x, (p.y - mouth.y) * 1.5);
    const meal = meals.filter((p) => gapTo(p) < SIGHT && sees(h, p)).sort((a, b) => gapTo(a) - gapTo(b))[0];
    h.want = 0;
    h.vx = h.dir * 1.1;
    h.vy = Math.sin(time * 0.6 + h.home.x) * 0.35 + (h.home.y - h.y) * 0.25;
    if (Math.abs(h.x - h.home.x) > RANGE && Math.sign(h.x - h.home.x) === h.dir) h.dir *= -1;
    const blocked = field.solid(h.x + h.dir * HUNTER_SIZE * 2.1, h.y) < 0.4;
    // It turns before rock, unless it is after somebody: then the rock stops it.
    if (blocked && !(meal && (meal.x - mouth.x) * h.dir >= 0)) h.dir = Math.sign(h.home.x - h.x) || -h.dir;
    else if (meal) {
      const size = partySize(meal.points);
      const gap = gapTo(meal);
      if ((meal.x - mouth.x) * h.dir < -size) h.dir = Math.sign(meal.x - h.x) || h.dir;
      else {
        h.want = clamp(1 - (gap - 1.7) / 3.3, 0, 1);
        h.vx += h.dir * h.want * 2.9;
        h.vy += Math.sign(meal.y - h.y) * h.want * 1.5;
        if (gap < size * 1.4 + HUNTER_SIZE * 0.25) {
          h.shut = 1.5;
          sendHome(meal, BY_HUNTER);
        }
      }
    }
    h.x += h.vx * dt;
    h.y = Math.min(map.surface - 0.3 - HUNTER_SIZE, h.y + h.vy * dt);
    pushFishOut(field.solid, h, h.dir, lean(h), HUNTER_SIZE);
  }
  function tendPearl(dt: number): void {
    if (!pearl) {
      if ((pearlIn -= dt) <= 0) pearl = openSpot(1.6);
      return;
    }
    const { x, y } = pearl;
    const by = alive().find((p) => p.quiet < ASLEEP && Math.hypot(p.x - x, p.y - y) < PEARL_REACH + partySize(p.points));
    if (!by) return;
    by.points += PEARL_WORTH;
    told.push({ k: 'ate', by: by.id, what: 'pearl', i: 0, turn: 0 });
    pearl = null;
    pearlIn = PEARL_EVERY;
  }
  /** The freezing water, and those who walked away. */
  function tire(p: Player, dt: number): void {
    if (!mode.lives || p.lives <= 0) return;
    const gone = p.quiet > (p.seq < 0 && p.life === firstLife ? LOADING : WALKED_AWAY);
    if (gone) p.lives = 1;
    const cold = Math.abs(p.x - middle) > (warmAt(mode, map, time) ?? Infinity);
    p.cold = Math.max(0, p.cold + (cold && p.rest <= 0 && p.seq >= 0 ? dt : -2 * dt));
    if (p.cold > FREEZES || gone) sendHome(p, BY_COLD);
  }
  /** One fish left of more than one, or none at all. */
  function settleRound(dt: number): void {
    most = Math.max(most, players.size);
    const swim = alive().length;
    if (!mode.lives || swim > 1 || (swim === 1 && most < 2)) return void (ending = LAST_LOOK);
    if ((ending -= dt) <= 0) left = 0;
  }
  const ranked = (a: Player, b: Player): number => (mode.lives ? b.lives - a.lives || b.outAt - a.outAt : 0) || b.points - a.points;
  const settle = (f: { x: number; y: number; vx: number; vy: number; dir: number }, size: number): void => {
    f.y = Math.min(f.y, map.surface - 0.6 - size);
    if (size === HUNTER_SIZE) pushFishOut(field.solid, f, f.dir, lean(f), size);
    else pushOut(field.solid, f, 0, 0, 0.2 + size * 0.7);
  };
  /** Whether `p` may bite `q` now, or could a moment ago. */
  const mayBite = (p: Player, q: Player): boolean => {
    const [mine, theirs] = [partySize(p.points), partySize(q.points)];
    return [q.dir, ...(q.turned < TURNED ? [-q.dir] : [])].some((dir) => [p.dir, ...(p.turned < TURNED ? [-p.dir] : [])].some((own) => canBite(mode, { x: p.x, dir: own, size: mine }, { x: q.x, dir, size: theirs }, 1)));
  };
  const reaches = (p: Player, q: { x: number; y: number }, size: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) < partySize(p.points) * 2.8 + size * 1.5 + SLACK;

  return {
    field,
    join(id, atMost = Infinity) {
      players.set(id, { ...NO_FISH, ...homeFor(id), id, dir: 1, points: 0, safe: true, life: firstLife, rest: SAFE, quiet: 0, seq: -1, cold: 0, turned: 9, outAt: -1, lives: !mode.lives ? 1 : time > TOO_LATE ? 0 : Math.min(mode.lives, atMost) });
      const p = players.get(id)!;
      told.push({ k: 'bitten', id, by: id, x: p.x, y: p.y, life: firstLife, lives: p.lives });
    },
    leave(id) {
      const lives = players.get(id)?.lives;
      players.delete(id);
      return lives;
    },
    moved(id, m) {
      const p = players.get(id);
      // Old news, or sent before it heard that it was bitten.
      if (!p || p.lives <= 0 || m.life !== p.life || m.n <= p.seq) return;
      p.seq = m.n;
      p.quiet = 0;
      p.x = clamp(m.x, west, east);
      p.y = clamp(m.y, bottom, map.sky ?? map.surface);
      p.vx = m.vx;
      p.vy = m.vy;
      if (m.dir !== p.dir) p.turned = 0;
      p.dir = m.dir;
    },
    claim(id, what, i, turn) {
      const p = players.get(id);
      if (!p || p.lives <= 0 || p.quiet >= ASLEEP) return;
      const size = partySize(p.points);
      if (what === 'prey') {
        const f = prey[i];
        if (!f || f.turn !== turn || !bites(size, f.size) || !reaches(p, f, f.size)) return;
        p.points += preyWorth(f.size);
        told.push({ k: 'ate', by: id, what, i, turn });
        place(f);
      } else if (what === 'hunter') {
        const h = hunters[i];
        if (!h || h.away || h.turn !== turn || !bites(size, HUNTER_SIZE) || !reaches(p, h, HUNTER_SIZE)) return;
        p.points += HUNTER_WORTH;
        h.away = true;
        h.back = HUNTER_BACK;
        h.turn++;
        told.push({ k: 'ate', by: id, what, i, turn });
      } else {
        const q = players.get(i);
        if (!q || q === p || q.life !== turn || p.rest > 0 || !canBeBitten(q) || !mayBite(p, q) || !reaches(p, q, partySize(q.points))) return;
        p.points += mode.worth;
        sendHome(q, id);
      }
    },
    step(dt) {
      time += dt;
      left = Math.max(0, left - dt);
      for (const p of players.values()) {
        p.rest = Math.max(0, p.rest - dt);
        p.quiet += dt;
        p.turned += dt;
        p.safe = p.rest > 0 || p.quiet >= ASLEEP;
      }
      for (const f of prey) drift(f, dt);
      for (const h of hunters) hunt(h, dt);
      spread({ prey, hunters: hunters.filter((h) => !h.away), hunterSize: HUNTER_SIZE, players: alive().filter((p) => p.rest <= 0 && p.quiet < ASLEEP).map((p) => ({ ...p, size: partySize(p.points) })), settle });
      for (const p of alive()) tire(p, dt);
      settleRound(dt);
      tendPearl(dt);
    },
    news() {
      const out = told;
      told = [];
      return out;
    },
    view: (t) => ({ k: 'sea', t, left, swimmers: [...players.values()], prey, hunters, pearl, warm: warmAt(mode, map, time) }),
    scores() {
      const all = [...players.values()].sort(ranked);
      return all.map((p) => ({ id: p.id, points: p.points, place: all.findIndex((q) => ranked(q, p) === 0) + 1 }));
    },
    skip(seconds) {
      time += seconds;
      left = Math.max(1, left - seconds);
    },
    hurry: (seconds) => void (left = Math.min(left, seconds)),
    get left() {
      return left;
    },
  };
}
