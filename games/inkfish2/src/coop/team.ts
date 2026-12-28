/**
 * What a team does together: tiny bubbles, shared growth, freeing friends, skills, and the way out. Doors and crystals are in `locks.ts`, shining pearls in `carry.ts`, the giant in `giant.ts`.
 * Runs on the host's device and works everything out from where the players are, so no screen has to report anything. No graphics here.
 */
import type { Field } from '../levels/field';
import { bodyRadius, sizeOf } from '../logic/growth';
import { makeTrack } from '../party/motion';
import { ASLEEP, GROW_AT, partySize, stepFor } from '../party/rules';
import { makeBreaths } from './breath';
import { makeCoopBoss, type BossAt } from './boss';
import { makeDusk } from './dusk';
import type { EelMood } from '../logic/eel';
import { makeRootEels } from './rootEels';
import { makeKeys, type Load } from './carry';
import { GIANT_SIZE, giantBites, makeCoopGiant, type GiantAt } from './giant';
import type { FryAt } from './herd';
import type { CoopLevel } from './levels';
import type { Spot } from './light';
import { makeLocks, PASS, type PuzzleAt } from './locks';
import type { SeedAt } from './seed';
import { sharesOf, SWAP, type SkillId } from './skills';

/** A caught fish gets free by itself after this many seconds, so nobody ever waits for ever. */
export const CAUGHT = 20;
/** From this far hunters smell a Sweet scent. */
const SMELLS = 22;
/** A drop of it stays behind this often, in seconds, and so many of them last. */
const SCENT_EVERY = 0.4;
const SCENT_LONG = 45;
/** How near a friend must come to free you. */
const FREES = 1.5;
/** Seconds nothing can catch you after that. */
const SPARED = 3;
/** With everybody caught for this long, the team has lost. */
const HOPELESS = 2.4;
export const TINY = 25;
const TINY_BACK = 6;
const TAKE = 0.9;
/** How near the middle of the light everybody has to be. */
export const EXIT_WIDE = 3.4;
/** They all stay in it for this long. */
const HOLD = 0.8;
/** A moment to see that it is over. */
const LAST_LOOK = 1.6;
/** Points of food for two players count this much. More players find more, so each meal counts less. */
const SHARE = 1.2;
/** A bubble with a friend in it needs this much water around it. */
const ROOMY = 1.2;
const LATE = 400;
/** Seconds the giant sees stars after it has run into a crystal. Meanwhile its pearls are free to take. */
export const DIZZY = 8;
const BELLY = GIANT_SIZE * 0.6 + 0.5;

export interface Mate {
  readonly id: number;
  /** What it has found. */
  skill: SkillId | null;
  x: number; y: number; vx: number; vy: number;
  readonly dir: number;
  points: number;
  life: number;
  rest: number;
  readonly quiet: number;
  safe: boolean;
  stun: number;
  /** Seconds left in a bubble, waiting for a friend. */
  trap: number;
  /** Seconds left of being tiny. */
  tiny: number;
}
export type TeamNews =
  | { readonly k: 'trap'; readonly id: number; readonly x: number; readonly y: number; readonly life: number }
  /** `by` is null when the bubble popped by itself. */
  | { readonly k: 'free'; readonly id: number; readonly by: number | null }
  | { readonly k: 'tiny'; readonly id: number; readonly on: boolean };

export interface TeamView {
  /** What the team has eaten, on the scale of `GROW_AT`. */
  readonly food: number;
  /** One for each plate, door by door. */
  readonly plates: readonly boolean[];
  /** How far each door has rolled, 0 to 1. */
  readonly gates: readonly number[];
  /** The puzzles of the doors, one for each door. */
  readonly puzzles: readonly PuzzleAt[];
  /** The shy little ones, herd by herd. */
  readonly fry: readonly FryAt[];
  /** The heavy seeds, door by door. */
  readonly seeds: readonly SeedAt[];
  /** Which bubble springs blow. */
  readonly blows: readonly boolean[];
  /** What each root eel does. */
  readonly eels: readonly EelMood[];
  readonly broken: readonly boolean[];
  /** Shining pearls that are where they belong, then those that open doors. And the hidden ones the team has. */
  readonly keys: readonly boolean[];
  /** Where the shining pearls are that have to be carried somewhere. */
  readonly loads: readonly Load[];
  readonly pearls: readonly boolean[];
  /** Tiny bubbles that are there now. */
  readonly shrinkers: readonly boolean[];
  /** Who has which skill. */
  readonly skills: readonly { readonly id: number; readonly skill: SkillId }[];
  /** Skills that are there to take now. */
  readonly gifts: readonly boolean[];
  readonly open: boolean;
  /** How many are in the light. */
  readonly inside: number;
  readonly giant: GiantAt | null;
  readonly boss: BossAt | null;
}
export interface Team {
  /** Rock, and every door and crystal that is still shut. */
  readonly field: Field;
  readonly view: TeamView;
  readonly result: 'won' | 'lost' | undefined;
  readonly over: boolean;
  /** Where somebody who comes in later starts. */
  homeFor(id: number): { readonly x: number; readonly y: number };
  eat(worth: number): void;
  /** Something bit this player. Says whether they are caught now. */
  bite(p: Mate): boolean;
  /** The freshest Sweet scent that a hunter at this place can swim to: a friend, or the way they went. */
  scentAt(x: number, y: number, sees: (to: Spot) => boolean): Spot | undefined;
  /** Whether the giant had them, `seen` being the moment on that player's screen. */
  snap(p: Mate, seen: number): void;
  mark(t: number): void;
  step(dt: number, time: number, hunters?: readonly Spot[]): void;
  give(food: number): void;
}

export function makeTeam(level: CoopLevel, rock: Field, mates: () => readonly Mate[], tell: (n: TeamNews) => void, random: () => number): Team {
  const pearls = level.pearls.map(([x, y]) => ({ x, y, taken: false }));
  const shrinkers = (level.shrinkers ?? []).map(([x, y]) => ({ x, y, back: 0 }));
  const top = GROW_AT[level.full - 1]!;
  /** How long somebody has stayed at a skill to swap for it. */
  const stays = new Map<number, { readonly gift: number; readonly for: number }>();
  /** Where those with a Sweet scent have been, the newest first. */
  const trails = new Map<number, readonly Spot[]>();
  let scentIn = 0;
  let food: number = GROW_AT[level.begin - 1]!;
  let result: Team['result'];
  let hopeless = 0;
  let inLight = 0;
  let inside = 0;
  let ending = LAST_LOOK;

  const locks = makeLocks(level, rock, random);
  const breaths = makeBreaths(level, () => locks.laid);
  const eels = makeRootEels(rock.holes, level.surface);
  const { field } = locks;
  const { solid } = field;
  const giant = level.giant && makeCoopGiant(level, field, locks.clear);
  const def = level.boss;
  const boss = def && giant && (def.name === 'Duskmane' ? makeDusk(level, def.seed, giant, field.solid, () => breaths.on) : makeCoopBoss(level, def.lamps, giant, locks));
  /** What the giant wants more than anything else. */
  const bait: SkillId = def?.name === 'Duskmane' ? 'lantern' : 'lure';
  const giantSeen = makeTrack();
  let marked = -Infinity;

  const awake = (p: Mate): boolean => p.quiet < ASLEEP;
  const free = (p: Mate): boolean => p.trap <= 0 && awake(p);
  const near = (p: Mate, q: { readonly x: number; readonly y: number }, r: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) < r + partySize(p.points);
  const ready = (): boolean => stepFor(food) >= level.full && keys.got.slice(0, level.keys?.length ?? 0).every(Boolean) && (!boss || boss.at.mood === 'free');
  const pointsOf = (p: Mate): number => (p.tiny > 0 ? 0 : Math.floor(food));

  /** The nearest water, going round rock and shut doors, with room for a friend beside the bubble. */
  function roomNear(x: number, y: number): { x: number; y: number } {
    const STEP = 0.4;
    const seen = new Set(['0,0']);
    const queue: [number, number][] = [[0, 0]];
    for (let n = 0; n < queue.length && n < 9000; n++) {
      const [i, j] = queue[n]!;
      const at = { x: x + i * STEP, y: y + j * STEP };
      if (solid(at.x, at.y) >= ROOMY && at.y < level.surface - 1) return at;
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as const) {
        const key = `${a},${b}`;
        if (seen.has(key) || solid(x + a * STEP, y + b * STEP) < 0.12 || y + b * STEP > level.surface) continue;
        seen.add(key);
        queue.push([a, b]);
      }
    }
    return { x, y };
  }
  const keys = makeKeys(level, giant, roomNear);
  /** A boss that is free of its crust means nobody any harm. */
  const calm = (): boolean => boss?.at.mood === 'free';
  function release(p: Mate, by: Mate | null): void {
    p.trap = 0;
    p.rest = SPARED;
    p.safe = true;
    tell({ k: 'free', id: p.id, by: by?.id ?? null });
  }
  function bite(p: Mate): boolean {
    if (p.trap > 0) return false;
    Object.assign(p, roomNear(p.x, p.y), { vx: 0, vy: 0, stun: 0, trap: CAUGHT });
    p.life++;
    tell({ k: 'trap', id: p.id, x: p.x, y: p.y, life: p.life });
    return true;
  }

  function tendMates(dt: number, all: readonly Mate[]): void {
    for (const p of all) {
      if (p.tiny > 0) {
        p.tiny -= dt;
        // Never while the water around it is too narrow for its real size.
        if (p.tiny <= 0 && solid(p.x, p.y) < bodyRadius(sizeOf(stepFor(food))) + 0.12) p.tiny = 0.1;
        if (p.tiny <= 0) {
          p.tiny = 0;
          tell({ k: 'tiny', id: p.id, on: false });
        }
      }
      p.points = pointsOf(p);
      if (p.trap <= 0) continue;
      p.trap = Math.max(0, p.trap - dt);
      const by = all.find((q) => q !== p && free(q) && near(q, p, FREES));
      if (by || p.trap <= 0) release(p, by ?? null);
    }
  }
  function tendThings(dt: number, all: readonly Mate[]): void {
    const taker = (at: { readonly x: number; readonly y: number }): Mate | undefined => all.find((p) => free(p) && near(p, at, TAKE));
    for (const q of pearls) q.taken ||= taker(q) !== undefined;
    for (const s of shrinkers) {
      s.back = Math.max(0, s.back - dt);
      const by = s.back > 0 ? undefined : all.find((p) => free(p) && p.tiny < TINY - 3 && near(p, s, TAKE));
      if (!by) continue;
      if (by.tiny <= 0) tell({ k: 'tiny', id: by.id, on: true });
      by.tiny = TINY;
      by.points = 0;
      s.back = TINY_BACK;
    }
  }
  /** A skill floats where it was found until enough friends have it. Whoever swaps it, leaves or finds another puts it back. */
  const isThere = (id: SkillId): boolean => mates().filter((p) => p.skill === id).length < sharesOf(mates().length);
  function tendSkills(dt: number, all: readonly Mate[]): void {
    for (const p of all) {
      const gift = free(p) ? level.gifts.findIndex((g) => g.id !== p.skill && isThere(g.id) && near(p, { x: g.at[0], y: g.at[1] }, TAKE)) : -1;
      if (gift < 0) {
        stays.delete(p.id);
        continue;
      }
      const had = stays.get(p.id);
      const stayed = (had?.gift === gift ? had.for : 0) + dt;
      stays.set(p.id, { gift, for: stayed });
      if (p.skill && stayed < SWAP) continue;
      p.skill = level.gifts[gift]!.id;
      stays.delete(p.id);
    }
  }
  function tendScent(dt: number, all: readonly Mate[]): void {
    const sweet = all.filter((p) => p.skill === 'lure' && free(p) && p.rest <= 0 && p.y < level.surface);
    for (const id of trails.keys()) if (!sweet.some((p) => p.id === id)) trails.delete(id);
    const drops = (scentIn -= dt) <= 0;
    if (drops) scentIn = SCENT_EVERY;
    // The first is where they are now, the others stay in the water for a while.
    for (const p of sweet) {
      const old = (trails.get(p.id) ?? []).slice(drops ? 0 : 1, SCENT_LONG);
      trails.set(p.id, [{ x: p.x, y: p.y }, ...old]);
    }
  }
  function judge(dt: number, all: readonly Mate[]): void {
    if (result) return void (ending -= dt);
    const here = all.filter(awake);
    const [ex, ey] = level.exit;
    inside = ready() ? here.filter((p) => free(p) && Math.hypot(p.x - ex, p.y - ey) < EXIT_WIDE).length : 0;
    inLight = here.length > 0 && inside === here.length ? inLight + dt : 0;
    // Alone you cannot lose: the bubble pops, and you go on.
    hopeless = here.length > 1 && here.every((p) => p.trap > 0) ? hopeless + dt : 0;
    if (inLight >= HOLD) result = 'won';
    else if (hopeless >= HOPELESS && !letGo(here)) result = 'lost';
  }
  /** At a boss nobody has to begin the whole level again: it lets everybody go, and the same round begins anew. */
  function letGo(here: readonly Mate[]): boolean {
    // Only once every door before it is open, or being caught would be a way past them.
    if (!boss || !(level.gates ?? []).every((g, i) => g.boss || locks.gates[i]! >= PASS)) return false;
    const [bx, by] = level.boss!.back;
    here.forEach((p, i) => {
      Object.assign(p, roomNear(bx - (i % 3) * 2, by), { vx: 0, vy: 0 });
      p.life++;
      tell({ k: 'trap', id: p.id, x: p.x, y: p.y, life: p.life });
      release(p, null);
    });
    hopeless = 0;
    boss.again();
    return true;
  }

  return {
    field, bite,
    get view(): TeamView {
      return {
        food, plates: locks.plates, puzzles: locks.puzzles, fry: locks.fry, seeds: [...locks.seeds, ...(boss?.seed ? [boss.seed] : [])], blows: breaths.on, eels: eels.moods, gates: locks.gates, broken: locks.broken,
        keys: keys.got, loads: keys.loads, pearls: pearls.map((p) => p.taken), shrinkers: shrinkers.map((s) => s.back <= 0),
        skills: mates().flatMap((p) => (p.skill ? [{ id: p.id, skill: p.skill }] : [])), gifts: level.gifts.map((g) => isThere(g.id)), open: ready(), inside, giant: giant?.at ?? null, boss: boss?.at ?? null,
      };
    },
    get result() {
      return result;
    },
    get over() {
      return result !== undefined && ending <= 0;
    },
    homeFor(id) {
      const friend = mates().find((p) => p.id !== id && free(p));
      const [x, y] = level.homes[id % level.homes.length]!;
      return friend && doorsBehind(friend.x) ? roomNear(friend.x, friend.y) : { x, y };
    },
    eat: (worth) => void (food = Math.min(top, food + (worth * SHARE) / Math.max(2, mates().length))),
    scentAt: (x, y, sees) => [...trails.values()].flatMap((l) => {
      const at = l.find((p) => Math.hypot(p.x - x, p.y - y) < SMELLS && sees(p));
      return at ? [at] : [];
    }).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0],
    snap(p, seen) {
      if (calm()) return;
      if (!giant || giant.rests > 0 || p.rest > 0 || p.trap > 0 || !awake(p) || p.y > level.surface + 0.2) return;
      const at = giantSeen.at(Math.max(marked - LATE, Math.min(marked + LATE, seen)));
      if (!at || !giantBites(at, giant.at.dir, p, partySize(p.points))) return;
      if (bite(p)) giant.fed();
    },
    mark(t) {
      marked = t;
      if (giant) giantSeen.push(t, { x: giant.at.x, y: giant.at.y, vx: giant.at.vx, vy: giant.at.vy });
    },
    step(dt, time, hunters) {
      const all = mates();
      tendMates(dt, all);
      // Somebody whose phone is locked cannot help either.
      locks.step(dt, time, all, free, all.filter(awake).length < 2, [...(hunters ?? []), ...eels.loose], giant?.at);
      breaths.step(dt, all, free, awake);
      eels.step(dt, all, free, bite);
      keys.step(all, free);
      for (const [i, door] of keys.doors.entries()) if (door) locks.unlock(i);
      tendThings(dt, all);
      tendSkills(dt, all);
      tendScent(dt, all);
      giant?.step(dt, time, all.filter((p) => !calm() && free(p) && p.rest <= 0 && p.y < level.surface + 0.2).map((p) => ({ id: p.id, x: p.x, y: p.y, size: partySize(p.points), sweet: p.skill === bait })));
      const nose = giant?.charge;
      // Something as heavy as a boss breaks a crystal with its belly too, and never comes to rest on one.
      if (nose && (locks.ram(nose.x, nose.y, nose.r) || (boss && locks.ram(giant!.at.x, giant!.at.y, BELLY)))) {
        giant!.stun(DIZZY);
        boss?.crashed();
      }
      boss?.step(dt, all, free, all.filter(awake).length < 2);
      if (calm()) for (const [i, g] of (level.gates ?? []).entries()) if (g.boss) locks.unlock(i);
      judge(dt, all);
    },
    give: (to) => void (food = Math.min(top, to)),
  };
  /** Somebody is past a door already, so the first bay is no longer the place to begin. */
  function doorsBehind(x: number): boolean {
    return locks.past(x) || x > level.start[0] + 30;
  }
}
