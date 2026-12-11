import { maxHpFor } from './body';
import { stepHits, stepPuddles, stepShots } from './combat';
import { MOVE, POTION, SHADOW, STEP, TILE } from './constants';
import { stepFoes } from './foeAI';
import { firstLoopLayout, generate } from './generator';
import { START_ROBE, START_WAND } from './items';
import { keptLines } from './kept';
import type { Layout } from './layout';
import { flintActions } from './actions';
import { moveFlint, pressesOf } from './flint';
import { stepCircle, stepPickups, stepStudy } from './interact';
import type { Profile } from './profile';
import { withLoopDone } from './progress';
import { hashInt, Rng } from './rng';
import { withGnashLesson } from './tells';
import { stepRooms } from './roomState';
import { resolveCompare, stepAllyLife, stepPools } from './shadows';
import { spawnFoes, spawnThings } from './spawn';
import type { EndCause, Flint, Input, Item, SimEvent, World } from './state';
import { NO_INPUT } from './state';
import { flintManaMax } from './world';

export interface LoopOptions {
  /** Overrides hash(loopCount) (dev ?seed=). */
  readonly seed?: number;
  /** Loop 1's fixed layout; defaults to "this is the first loop". */
  readonly scripted?: boolean;
  /** A ready layout (tests and the dev harness). */
  readonly layout?: Layout;
}

/** The loop seed: the dungeon "decides" from the loop number, so replays are reproducible. */
export const loopSeed = (p: Profile): number => hashInt(p.loopCount);

export interface LoopResult {
  readonly profile: Profile;
  readonly kept: readonly string[];
  readonly lost: readonly Item[];
  readonly cause: EndCause;
  readonly time: number;
}

/** Everything that resets. A new loop is just `new Loop(profile)`. */
export class Loop {
  readonly w: World;

  constructor(profile: Profile, opts: LoopOptions = {}) {
    this.w = createWorld(profile, opts);
  }

  step(input: Input): readonly SimEvent[] {
    stepWorld(this.w, input);
    return this.w.events;
  }

  get ended(): World['ended'] {
    return this.w.ended;
  }

  quit(): void {
    if (!this.w.ended) this.w.ended = { cause: 'quit', time: this.w.time };
  }

  /** The kept profile (loop counted), what was kept, and what was lost. */
  finish(): LoopResult {
    const w = this.w;
    const f = w.flint;
    const learned = withGnashLesson(w);
    const profile = withLoopDone(learned);
    return {
      profile,
      kept: keptLines(w.startProfile, learned),
      lost: [f.wand, f.robe, f.charm, f.scroll].filter((i): i is Item => i !== null),
      cause: w.ended?.cause ?? 'quit',
      time: w.time,
    };
  }
}

export function createWorld(profile: Profile, opts: LoopOptions = {}): World {
  const scripted = opts.scripted ?? profile.loopCount === 0;
  const layout: Layout = opts.layout ?? (scripted ? firstLoopLayout() : generate(opts.seed ?? loopSeed(profile), 1, profile));
  const rng = new Rng(hashInt(layout.seed ^ 0x51ed) ^ profile.loopCount);
  let id = 0;
  const nextId = (): number => ++id;
  const foes = spawnFoes(layout, rng, nextId, scripted);
  const things = spawnThings(layout, nextId);
  const start = layout.spawns.find((s) => s.kind === 'start') ?? layout.spawns[0]!;
  const w: World = {
    profile, startProfile: profile, rng, layout, grid: { w: layout.w, h: layout.h, tiles: layout.tiles.slice() }, tilesVersion: 0,
    time: 0, timeScale: 1, flint: newFlint((start.x + 0.5) * TILE, (start.y + 1) * TILE, profile.manaMax),
    foes, shots: [], hits: [], pools: [], pickups: [], puddles: [], things, ally: null, compare: null, circle: null,
    glow: 0, room: start.room, cleared: new Set(), locked: null, revealed: new Set(), crates: new Map(), visited: new Set([start.room]),
    mossVisits: 0, dying: 0, ended: null,
    stats: { time: 0, roomsReached: new Set([start.room]), hpLost: {}, casts: {}, bindsTried: 0, bindsWon: 0, kills: 0, fizzles: 0, gnashSeconds: 0, gnashBeaten: false, gnashHurt: {} },
    events: [], prev: NO_INPUT, nextId: id + 1000, scripted, bossSeen: 0,
  };
  w.flint.mana = flintManaMax(w);
  return w;
}

function newFlint(x: number, feet: number, mana: number): Flint {
  const base = { level: 1, robe: START_ROBE, wand: START_WAND, charm: null };
  const hp = maxHpFor(base);
  return {
    body: { x: x - MOVE.bodyW / 2, y: feet - MOVE.bodyH, w: MOVE.bodyW, h: MOVE.bodyH, vx: 0, vy: 0, onGround: true },
    facing: 1, hp, maxHp: hp, mana, level: 1, xp: 0, coyote: 0, buffer: 0, airJumps: 1, jumpHeld: false,
    roll: 0, rollDir: 1, rollCd: 0, airRollUsed: false, invuln: 0, onLadder: false, dropThrough: 0, cast: null,
    spellCd: [0, 0, 0, 0], wandCd: 0, sinceCast: 9, ward: null, potions: POTION.charges, wand: START_WAND, robe: START_ROBE,
    charm: null, scroll: null, study: 0, crumbleT: 0,
  };
}

/** One fixed 60 Hz step. Slow-mo (swap card, falling) shrinks the step, never skips it. */
export function stepWorld(w: World, input: Input): void {
  w.events = [];
  if (w.ended) return;
  let pr = pressesOf(input, w.prev);
  w.prev = input;
  w.timeScale = 1;
  if (w.compare) {
    w.timeScale = SHADOW.compareScale;
    w.compare.t -= STEP;
    if (pr.call || pr.roll || w.compare.t <= 0) resolveCompare(w, !pr.roll);
    pr = { ...pr, call: false, roll: false };
  }
  if (w.dying > 0) {
    w.timeScale = 0.35;
    w.dying -= STEP;
    if (w.dying <= 0) w.ended = { cause: w.scripted ? 'swatted' : 'fell', time: w.time };
  }
  const dt = STEP * w.timeScale;
  w.time += dt;
  w.stats.time = w.time;
  if (w.circle) stepCircle(w, input, dt);
  else if (w.dying <= 0) {
    moveFlint(w, input, pr, dt);
    flintActions(w, input, pr, dt);
  }
  stepStudy(w, dt);
  stepFoes(w, dt);
  stepAllyLife(w, dt, w.ally?.foe?.state !== 'idle' && w.ally?.foe !== null);
  stepShots(w, dt);
  stepHits(w, dt);
  stepPools(w, dt);
  stepPuddles(w, dt);
  stepPickups(w, dt);
  stepRooms(w, dt);
  if (w.flint.body.y > w.grid.h * TILE) w.dying = Math.max(w.dying, 0.01);
}
