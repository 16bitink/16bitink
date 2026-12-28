/** What shuts a passage in a level for friends: stone doors, each with a puzzle of its own, and crystals. Runs on the host's device. No graphics here. */
import type { Field } from '../levels/field';
import { bodyRadius, breaks } from '../logic/growth';
import { partySize, stepFor } from '../party/rules';
import { makeBuds } from './buds';
import { makeHerd, type FryAt } from './herd';
import type { CoopLevel } from './levels';
import { fill, lightWay } from './light';
import { makeSeed, type Seed, type SeedAt } from './seed';
import { ownOf } from './skills';
import type { Mate } from './team';
import { makeWall } from './wall';

/** A plate glows on for this long after you leave it, in seconds: two players never have to be exact. */
export const GLOWS = 1.2;
export const PLATE_REACH = 1.3;
/** Seconds a door takes to roll away, and how far it must be before you may pass. */
const ROLL = 1.7;
export const PASS = 0.55;
/** Two friends push a great crystal at the same time when they do so within this many seconds. */
export const PUSHES = 1.5;
/** From this near you push. */
const TOUCH = 0.5;
/** A crystal only grows back with so much water between it and a fish, or the giant. */
const ELBOW = 3;
const GIRTH = 6;
/** Crystals above this need are for the giant alone. */
export const GIANT_ONLY = 9;

/** How far the puzzle of a door is: how full the far lamp is, shells touched, buds awake, or little ones at home. */
export interface PuzzleAt { readonly at: number; /** The colours on the painted wall, while somebody looks. Or which buds are awake. */ readonly order: readonly number[] }
export interface Locks {
  /** Rock, and every door and crystal that is still shut. */
  readonly field: Field;
  /** The same without the crystals: one can see through them. */
  clear(x: number, y: number): number;
  readonly plates: readonly boolean[];
  /** How far each door has rolled, 0 to 1. */
  readonly gates: readonly number[];
  readonly puzzles: readonly PuzzleAt[];
  readonly fry: readonly FryAt[];
  /** The heavy seeds, door by door. */
  readonly seeds: readonly SeedAt[];
  /** Which stoppers lie in their nests. Their seeds come after those of the doors. */
  readonly laid: readonly boolean[];
  readonly broken: readonly boolean[];
  /** The team is past a door that lies before `x`. */
  past(x: number): boolean;
  /** The pearl of this door has come. */
  unlock(door: number): void;
  /** Something huge runs its nose into this place. Says whether a crystal broke. */
  ram(x: number, y: number, r: number): boolean;
  /** The giant's crystals grow back, each as soon as nobody is in its place. */
  mend(): void;
  /** `hunters`: shy little ones do not go near them either. */
  step(dt: number, time: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean, hunters?: readonly { readonly x: number; readonly y: number }[], giant?: { readonly x: number; readonly y: number }): void;
}

export function makeLocks(level: CoopLevel, rock: Field, random: () => number): Locks {
  const gates = (level.gates ?? []).map((g) => ({ ...g, rolled: 0, rolling: false, opened: false }));
  const plates = gates.flatMap((gate) => gate.plates.map(([x, y]) => ({ x, y, gate, glows: 0 })));
  /** `pushed`: who pushes, and for how much longer that counts. */
  const crystals = level.crystals.map((c) => ({ ...c, broken: false, pushed: new Map<number, number>() }));

  const clear = (x: number, y: number): number => gates.reduce((d, g) => (g.rolled < PASS ? Math.min(d, Math.hypot(x - g.x, y - g.y) - g.r) : d), rock.solid(x, y));
  const solid = (x: number, y: number): number => crystals.reduce((d, c) => (c.broken ? d : Math.min(d, Math.hypot(x - c.x, y - c.y) - c.r)), clear(x, y));
  const puzzles = gates.map((g) => ({ lit: 0, wall: g.wall && makeWall(g.wall, random), herd: g.herd && makeHerd(g.herd, { solid }, level.surface), seed: g.seed && makeSeed(g.seed, { solid }, level.surface), buds: g.buds && makeBuds(g.buds, clear) }));

  const stoppers: readonly Seed[] = (level.stoppers ?? []).map((s) => makeSeed(s.seed, { solid }, level.surface, (x, y) => blowsAt(x, y)));
  const blowsAt = (x: number, y: number): boolean => (level.stoppers ?? []).some((s, k) => !stoppers[k]!.home && s.shuts.some((i) => Math.abs(x - level.springs![i]!.x) < level.springs![i]!.half && y > level.springs![i]!.y));

  let mending = false;
  let feared: readonly { readonly x: number; readonly y: number }[] = [];
  function solved(dt: number, time: number, i: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): boolean {
    const g = gates[i]!;
    const p = puzzles[i]!;
    if (g.light) {
      const [from, to] = [g.light.from, g.light.to].map(([x, y]) => ({ x, y })) as [{ x: number; y: number }, { x: number; y: number }];
      const way = lightWay(solid, from, to, all.filter((o) => free(o) && o.y < level.surface).map((o) => ({ id: o.id, x: o.x, y: o.y, mirror: o.skill === 'mirror' })));
      // Nobody can bend it twice alone.
      p.lit = g.opened ? 1 : fill(p.lit, dt, way.done || (alone && way.links.length > 0));
      return p.lit >= 1;
    }
    if (p.wall) {
      p.wall.step(dt, all, free, alone);
      return p.wall.done;
    }
    if (p.herd && g.herd!.follows) {
      p.herd.step(dt, time, alone ? [] : feared, all.filter((o) => free(o) && o.skill === 'lantern'));
      return p.herd.done;
    }
    if (p.herd) {
      // One friend alone cannot lead the hunters away and drive at the same time.
      p.herd.step(dt, time, [...all.filter(free), ...(alone ? [] : feared)]);
      return p.herd.done;
    }
    if (p.seed) {
      p.seed.step(dt, all, free, alone);
      return p.seed.home;
    }
    if (p.buds) {
      p.buds.step(dt, all, free, alone);
      return p.buds.done;
    }
    if (g.key || g.boss) return false;
    return plates.filter((b) => b.gate === g).every((b) => b.glows > 0);
  }
  function tendGates(dt: number, time: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void {
    for (const b of plates) {
      const held = all.some((p) => free(p) && Math.hypot(p.x - b.x, p.y - b.y) < PLATE_REACH + partySize(p.points));
      // With nobody left to help you, a plate you have touched stays lit.
      b.glows = held ? GLOWS : alone && b.glows > 0 ? b.glows : Math.max(0, b.glows - dt);
    }
    for (const [i, g] of gates.entries()) {
      if (g.hold) {
        // Open while somebody holds it. Never shut on a friend in a bubble, nor on somebody who is left alone.
        const inIt = g.rolled >= PASS && all.some((p) => p.trap > 0 && Math.hypot(p.x - g.x, p.y - g.y) < g.r + partySize(p.points) + 1);
        g.rolling = alone || inIt || plates.some((b) => b.gate === g && b.glows > 0);
      } else if (solved(dt, time, i, all, free, alone)) g.rolling = true;
      g.opened ||= g.rolling;
      g.rolled = Math.max(0, Math.min(1, g.rolled + (g.rolling ? dt : -dt) / ROLL));
    }
  }
  function tendCrystals(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void {
    for (const c of crystals) {
      if (c.broken) continue;
      for (const [id, left] of c.pushed) if (left <= dt) c.pushed.delete(id); else c.pushed.set(id, left - dt);
      for (const p of all) if (free(p) && breaks(c, stepFor(p.points), ownOf(p.skill)) && Math.hypot(p.x - c.x, p.y - c.y) < c.r + bodyRadius(partySize(p.points)) + TOUCH) c.pushed.set(p.id, PUSHES);
      c.broken = c.pushed.size >= (c.pair && !alone ? 2 : 1);
    }
  }
  function tendMending(all: readonly Mate[], giant: { readonly x: number; readonly y: number } | undefined): void {
    const gone = crystals.filter((c) => c.broken && c.need > GIANT_ONLY);
    const inIt = (c: (typeof crystals)[number], p: { readonly x: number; readonly y: number }, r: number): boolean => Math.hypot(p.x - c.x, p.y - c.y) < c.r + r;
    for (const c of gone) c.broken = all.some((p) => inIt(c, p, ELBOW)) || (giant !== undefined && inIt(c, giant, GIRTH));
    mending = gone.some((c) => c.broken);
  }
  return {
    field: { ...rock, solid },
    clear,
    get plates() {
      return plates.map((b) => b.glows > 0 || (!b.gate.hold && b.gate.rolling));
    },
    get gates() {
      return gates.map((g) => g.rolled);
    },
    get puzzles() {
      return puzzles.map((p) => ({ at: p.wall?.sung ?? p.herd?.in ?? p.buds?.woken.length ?? (p.seed ? Number(p.seed.home) : p.lit), order: p.wall?.order ?? p.buds?.woken ?? [] }));
    },
    get fry() {
      return puzzles.flatMap((p) => p.herd?.fry ?? []);
    },
    get seeds() {
      return [...puzzles.flatMap((p) => (p.seed ? [p.seed.at] : [])), ...stoppers.map((s) => s.at)];
    },
    get laid() {
      return stoppers.map((s) => s.home);
    },
    get broken() {
      return crystals.map((c) => c.broken);
    },
    past: (x) => gates.some((g) => g.opened && x > g.x),
    unlock: (i) => void (gates[i]!.rolling = true),
    ram(x, y, r) {
      const hit = crystals.find((c) => !c.broken && c.need > GIANT_ONLY && Math.hypot(x - c.x, y - c.y) < c.r + r);
      if (hit) hit.broken = true;
      return hit !== undefined;
    },
    mend: () => void (mending = true),
    step(dt, time, all, free, alone, hunters = [], giant) {
      feared = hunters;
      tendGates(dt, time, all, free, alone);
      for (const s of stoppers) s.step(dt, all, free, alone);
      tendCrystals(dt, all, free, alone);
      if (mending) tendMending(all, giant);
    },
  };
}
