import { clamp01, lerp, ramp } from '../short';
import {
  AGAIN_AT, AND_AGAIN_AT, AROUND_AT, BOATS_AT, CREW_AT, DOWN_AT, DRIFTED_AT, EVER_AT, HERMAN_AT, HUGE_AT, LOOP_S, MATE_AT, MOBY_AT, MONTHS_AT, PACIFIC_AT, pOf, RAMMED_AT,
  REAL_MOBY_AT, SO_AT, THIRTY_AT, TURNED_AT, WENT_AT, wrap, YEAR_AT, LATER_END, TURNED_INTO_AT,
} from './times';

export * from './times';

/**
 * "The real Moby-Dick sank a ship": on 20 November 1820, in the Pacific, a
 * sperm whale rammed the Nantucket whaleship Essex, turned, and rammed it
 * again; the ship sank and the crew drifted about three months in whaleboats;
 * the first mate, Owen Chase, wrote the account, and Herman Melville drew on
 * it for Moby-Dick (1851). Told by a narrator (words.ts), a new mood a
 * sentence, every beat a function of time over LOOP_S:
 *
 *   0     "A WHALE that sank a ship… and gave us Moby-Dick!" (epic): frame 1, a
 *         split view at the waterline, the sperm whale's square head smashing
 *         into the whaleship's side, planks flying, spray; the book pops up at
 *         "Moby-Dick".
 *   3.9   "1820, the Pacific." (tense): open ocean, grey-green, the ship small on
 *         it, a spout far off, the date written on the sea.
 *   5.9   "A huge sperm whale rammed the whaleship Essex…": back at the
 *         waterline, the whale charges in from the left and hits (first ram).
 *   8.8   "turned around…" (shock): from above the sea, its flukes rise and the
 *         wake loops round.
 *   9.7   "and rammed it AGAIN!": the head coming straight at us, then the
 *         second ram, a white flash, the biggest burst.
 *  11.1   "The ship went down," (sad): the smashed ship tips bow-first under;
 *         the crew row away, small, in a whaleboat.
 *  12.2   "and the crew drifted for months in tiny boats.": three tiny boats
 *         on an empty sea, suns and starry nights passing over.
 *  14.9   "The first mate wrote it all down…" (curious): the mate writing by
 *         lamplight.
 *  16.7   "and thirty years later,": his journal, the years ticking 1821 → 1851.
 *  17.8   "Herman Melville" (triumphant): his portrait in gold light.
 *  19.0   "turned it into the most famous whale story EVER!": the Moby-Dick
 *         book, rays, a burst of sparkles at "EVER".
 *  21.2   "So yes, the real Moby-Dick was…" (cheeky): the waterline again, the
 *         whale cruising in for the hit that is frame 1.
 */

export type SceneId = 'strike' | 'pacific' | 'turn' | 'front' | 'sink' | 'drift' | 'mate' | 'years' | 'melville' | 'book';

interface Segment {
  readonly id: SceneId;
  readonly start: number;
  /** Seconds it fades in over the scene before it (0: a hard cut). */
  readonly fade: number;
}

/** The scenes in order; each lasts until the next one. The strike (frame 1) runs on over the loop point. */
export const SEGMENTS: readonly Segment[] = [
  { id: 'pacific', start: YEAR_AT - 0.12, fade: 0.2 },
  { id: 'strike', start: HUGE_AT - 0.24, fade: 0.14 },
  { id: 'turn', start: TURNED_AT - 0.06, fade: 0.14 },
  { id: 'front', start: AND_AGAIN_AT - 0.04, fade: 0.1 },
  { id: 'strike', start: AGAIN_AT - 0.03, fade: 0 },
  { id: 'sink', start: WENT_AT - 0.08, fade: 0.18 },
  { id: 'drift', start: CREW_AT - 0.3, fade: 0.25 },
  { id: 'mate', start: MATE_AT - 0.08, fade: 0.2 },
  { id: 'years', start: THIRTY_AT - 0.14, fade: 0.18 },
  { id: 'melville', start: HERMAN_AT - 0.08, fade: 0.16 },
  { id: 'book', start: TURNED_INTO_AT - 0.06, fade: 0.18 },
  { id: 'strike', start: SO_AT - 0.12, fade: 0.2 },
];
export const SCENE_IDS: readonly SceneId[] = ['strike', 'pacific', 'turn', 'front', 'sink', 'drift', 'mate', 'years', 'melville', 'book'];

/** The scene on screen at t, the one under it while it fades in, and how far it has faded in. */
export function sceneAt(t: number): { readonly id: SceneId; readonly under: SceneId; readonly alpha: number } {
  const u = wrap(t);
  let i = SEGMENTS.length - 1;
  for (let k = 0; k < SEGMENTS.length; k++) if (u >= SEGMENTS[k]!.start) i = k;
  const seg = SEGMENTS[i]!;
  const prev = SEGMENTS[(i + SEGMENTS.length - 1) % SEGMENTS.length]!;
  const since = u >= seg.start ? u - seg.start : u + LOOP_S - seg.start;
  const alpha = seg.fade <= 0 ? 1 : clamp01(since / seg.fade);
  return { id: seg.id, under: prev.id, alpha: alpha * alpha * (3 - 2 * alpha) };
}

/** How much of scene `id` shows at t (1 on top, the fading-in share while a scene fades in over it). */
export function sceneAlpha(id: SceneId, t: number): number {
  const s = sceneAt(t);
  if (s.id === id) return s.alpha;
  return s.under === id ? 1 : 0;
}

// ---------------------------------------------------------------- the waterline: the whale hits the ship

/** The split view's waterline (screen y). */
export const WATER_Y = 1080;
/** The ship in the split view: its stem at the waterline (art px STEM) sits at x, scaled. */
export const SHIP_AT = { x: 650, scale: 1.7 } as const;
/** The whale's head (ram sprite) against the hull at the moment of the hit: the front of the head's middle. */
export const HIT = { x: 720, y: 985 } as const;
export const WHALE_SCALE = 1.7;
/** The ram pose turned a little more nose-up at the hit (radians, negative = up). */
export const HIT_TILT = -0.12;

/** The three hits: the hook's (just before the loop point, so frame 1 is mid-burst), "rammed", "AGAIN". */
export const IMPACTS = [LOOP_S - 0.1, RAMMED_AT + 0.02, AGAIN_AT + 0.02] as const;

export interface StrikePose {
  /** Seconds since the hit (negative while it comes in). */
  readonly dt: number;
  /** 1 for the first two hits, bigger for "AGAIN". */
  readonly power: number;
  /** The front of the whale's head (screen px). */
  readonly head: { readonly x: number; readonly y: number };
  /** Radians added to the ramming pose: nose-down and level while it cruises in, up into the hit. */
  readonly tilt: number;
  /** The ship jolted along and rolled by the hit. */
  readonly shipDx: number;
  readonly shipRoll: number;
  /** The camera shake. */
  readonly shake: { readonly x: number; readonly y: number };
  /** 0 .. 1: the white flash of "AGAIN". */
  readonly flash: number;
  /** 0 .. 1: the Moby-Dick book popped up in the corner. */
  readonly book: number;
}

/** Which hit a moment of the strike belongs to, and the seconds since it. */
function hitOf(t: number): { readonly dt: number; readonly index: 0 | 1 | 2 } {
  const u = wrap(t);
  if (u >= 5 && u < 9.9) return { dt: u - IMPACTS[1], index: 1 };
  if (u >= 9.9 && u < 15) return { dt: u - IMPACTS[2], index: 2 };
  return { dt: pOf(t) - (IMPACTS[0] - LOOP_S), index: 0 };
}

/** A decaying wobble after a hit. */
const ring = (dt: number, hz: number, decay: number): number => (dt < 0 ? 0 : Math.exp(-dt * decay) * Math.sin(dt * hz * 2 * Math.PI));

/** How long the whale cruises in before each hit (s), from off the left edge. */
const APPROACH = [2.9, 1.5, 0.5] as const;

export function strikeAt(t: number): StrikePose {
  const { dt, index } = hitOf(t);
  const power = index === 2 ? 1.5 : 1;
  // Coming in: from off the left edge, slow then fast; after the hit, a shove in and a slow recoil.
  const come = dt < 0 ? Math.pow(clamp01(-dt / APPROACH[index]!), 1.5) : 0;
  const after = dt >= 0 ? 18 * Math.sin(Math.min(dt, 0.25) / 0.25 * Math.PI / 2) - 40 * ramp(dt, 0.25, 2.2) : 0;
  const head = { x: HIT.x - 1300 * come + after, y: HIT.y + 120 * come + (dt >= 0 ? 10 * ramp(dt, 0.2, 2) : 0) };
  const tilt = HIT_TILT + 0.42 * Math.min(1, come * 2.2) + (dt >= 0 ? 0.03 * ring(dt, 0.8, 1.2) : 0);
  const kick = (dt < 0 ? 0 : Math.exp(-dt * 3.5)) * power;
  const book = Math.min(ramp(pOf(t), MOBY_AT - 0.08, MOBY_AT + 0.12), 1 - ramp(pOf(t), 3.65, 3.85)) + Math.min(ramp(t, REAL_MOBY_AT - 0.08, REAL_MOBY_AT + 0.12), 1 - ramp(t, 23.55, 23.8));
  return {
    dt,
    power,
    head,
    tilt,
    shipDx: (dt < 0 ? 0 : 26 * power * (1 - Math.exp(-dt * 8)) * Math.exp(-dt * 0.9)),
    shipRoll: 0.035 * power * ring(dt, 0.9, 1.1),
    shake: { x: 22 * kick * Math.sin(dt * 71), y: 16 * kick * Math.cos(dt * 57) },
    flash: index === 2 ? Math.max(0, 1 - Math.abs(dt + 0.01) / 0.16) : 0,
    book: clamp01(book),
  };
}

/** A flying plank splinter: where it starts relative to the hit, its throw, its spin and its size. */
export interface Splinter {
  readonly dx: number;
  readonly dy: number;
  readonly vx: number;
  readonly vy: number;
  readonly spin: number;
  readonly len: number;
  readonly w: number;
  readonly shade: number;
}

/** A tiny fixed pseudo-random sequence, so every frame draws the same burst. */
function seq(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const SPLINTERS: readonly Splinter[] = (() => {
  const r = seq(1820);
  return Array.from({ length: 24 }, () => {
    const a = -Math.PI / 2 + (r() - 0.2) * 2.2;
    const v = 260 + 620 * r();
    return { dx: (r() - 0.5) * 50, dy: (r() - 0.3) * 140, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: (r() - 0.5) * 12, len: 34 + 80 * r(), w: 9 + 12 * r(), shade: r() };
  });
})();

export const SPRAY: readonly Splinter[] = (() => {
  const r = seq(1851);
  return Array.from({ length: 46 }, () => {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.2;
    const v = 260 + 620 * r();
    return { dx: (r() - 0.5) * 220, dy: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: 0, len: 10 + 26 * r(), w: 0, shade: r() };
  });
})();

/** Where a thrown piece is `dt` s after the hit (gravity pulls it down). */
export function flight(p: Splinter, dt: number, power: number): { readonly x: number; readonly y: number; readonly rot: number } {
  return { x: p.dx + p.vx * dt * power, y: p.dy + p.vy * dt * power + 1400 * dt * dt, rot: p.spin * dt };
}

// ---------------------------------------------------------------- 1820, the Pacific

export function pacificAt(t: number): { readonly spout: number; readonly date: number; readonly push: number } {
  const u = wrap(t);
  return {
    spout: ramp(u, PACIFIC_AT - 0.1, PACIFIC_AT + 0.2) * (1 - ramp(u, PACIFIC_AT + 0.5, PACIFIC_AT + 1.2)),
    date: ramp(u, YEAR_AT, YEAR_AT + 0.25),
    push: ramp(u, YEAR_AT - 0.2, HUGE_AT),
  };
}

// ---------------------------------------------------------------- turned around

export function turnAt(t: number): { readonly flukes: number; readonly wake: number } {
  const u = wrap(t);
  return {
    flukes: ramp(u, TURNED_AT - 0.1, TURNED_AT + 0.3) * (1 - 0.6 * ramp(u, AROUND_AT + 0.25, AND_AGAIN_AT)),
    wake: ramp(u, TURNED_AT, AROUND_AT + 0.55),
  };
}

// ---------------------------------------------------------------- straight at us

export function frontAt(t: number): { readonly near: number } {
  const u = wrap(t);
  return { near: clamp01((u - (AND_AGAIN_AT - 0.04)) / (AGAIN_AT - AND_AGAIN_AT)) };
}

// ---------------------------------------------------------------- the ship goes down, the crew drift

export function sinkAt(t: number): { readonly sink: number; readonly row: number } {
  const u = wrap(t);
  return { sink: ramp(u, WENT_AT - 0.1, DOWN_AT + 0.45), row: clamp01((u - WENT_AT) / 1.4) };
}

/** The drift: `days` suns and nights gone over since it began (a whole number at each dawn). */
export function driftAt(t: number): { readonly days: number; readonly boats: number } {
  const u = wrap(t);
  return { days: lerp(0, 2.25, ramp(u, DRIFTED_AT - 0.1, MATE_AT)), boats: ramp(u, BOATS_AT - 0.15, BOATS_AT + 0.25) };
}

// ---------------------------------------------------------------- the first mate, the years, Melville, the book

export function mateAt(t: number): { readonly push: number; readonly flicker: number } {
  const u = wrap(t);
  return { push: ramp(u, MATE_AT - 0.1, THIRTY_AT), flicker: 0.85 + 0.1 * Math.sin(u * 23) + 0.05 * Math.sin(u * 61) };
}

/** The year on the counter: 1821 (the account in print) to 1851 (Moby-Dick), rolling over "thirty years later". */
export function yearAt(t: number): number {
  const u = wrap(t);
  return Math.round(lerp(1821, 1851, ramp(u, THIRTY_AT, LATER_END - 0.1)));
}

export function bookAt(t: number): { readonly rise: number; readonly sparkle: number; readonly rays: number } {
  const u = wrap(t);
  return { rise: ramp(u, TURNED_INTO_AT - 0.1, TURNED_INTO_AT + 0.35), sparkle: u < EVER_AT - 0.02 ? 0 : Math.exp(-(u - EVER_AT) * 1.6), rays: u * 0.25 };
}

export { MONTHS_AT };
