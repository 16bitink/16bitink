import type { Pt } from '../../../src/art/pen';
import { smoothPath } from '../monkseal/paths';
import { lerp, ramp, window01 } from '../short';
import {
  ATTACKED_AT, DRIVE_AT, EELS_AT, EELS_POOL_AT, EXPLORER_AT, FILMED_AT, FISHERMEN_AT, FOR_AT, IN_AT, LEAPING_AT, LOOP_S, SHOCK_AT, SHOCKS, SO_AT,
  TALL_AT, THEN_AT, THE_EELS_AT, TWO_AT, YEARS_AT, wrap,
} from './times';

export * from './times';

/**
 * "Electric eels vs a herd of horses": in March 1800, on the llanos of
 * Venezuela, Alexander von Humboldt watched fishermen drive about thirty
 * horses and mules into a muddy pool of electric eels; the eels pressed
 * against the horses and shocked them, and two horses drowned (Humboldt's
 * own account). For two centuries it read like a tall tale, until Kenneth
 * Catania (2016) filmed electric eels leaping out of the water to shock a
 * target (he isn't named on screen). Told by a narrator (words.ts), a new
 * mood a sentence, every beat a function of time over LOOP_S:
 *
 *   0     "Thirty horses and mules… versus a pool of electric EELS." (dramatic):
 *         frame 1, a big eel rearing out of the muddy pool, its chin on a horse's
 *         foreleg, arcs crackling; the herd behind in the dusk. More eels surface
 *         at "EELS".
 *   3.8   "In 1800, the explorer Alexander von Humboldt watched fishermen drive
 *         them into the eels' muddy pool." (nervous): the wide pool; the explorer
 *         steps in with his notebook; fishermen wave reeds; horses wade in; eels'
 *         backs break the surface.
 *   9.6   "The eels didn't flee… they ATTACKED, shocking again and again!"
 *         (surprised): two horses in the water, the eels' heads up and still,
 *         then up against the legs, a flash a word.
 *  13.3   "Two horses drowned." (sad): the light gone cold, empty rings on the
 *         water, a straw hat floating, the herd on the far bank, heads low.
 *  14.6   "For two hundred years, it sounded like a tall tale." (sarcastic): an
 *         old book, its pages riffling, a red "?" stamped on its engraving.
 *  17.2   "Then a scientist filmed the eels LEAPING out of the water to shock!"
 *         (excited): a lab tank, a camera's red light, the eel leaps up and puts
 *         its chin on the metal prop; arcs.
 *  20.4   "So yes, it really was…": back to frame 1's pose for the seam.
 */

export type SceneId = 'hook' | 'explorer' | 'attack' | 'drowned' | 'tale' | 'lab';

/** Each scene's start; it stays until the next has faded in over it. The hook comes back at the end. */
export const STARTS: Readonly<Record<SceneId, number>> = {
  hook: SO_AT - 0.14,
  explorer: IN_AT - 0.1,
  attack: THE_EELS_AT - 0.1,
  drowned: TWO_AT - 0.12,
  tale: FOR_AT - 0.1,
  lab: THEN_AT - 0.12,
};
export const FADE = 0.2;
export const SCENE_IDS: readonly SceneId[] = ['explorer', 'attack', 'drowned', 'tale', 'lab', 'hook'];
const AFTER: Readonly<Record<SceneId, SceneId>> = { hook: 'explorer', explorer: 'attack', attack: 'drowned', drowned: 'tale', tale: 'lab', lab: 'hook' };

export function sceneAlpha(id: SceneId, t: number): number {
  const u = wrap(t);
  if (id === 'hook') return u < STARTS.explorer + FADE ? 1 : u >= STARTS.hook ? ramp(u, STARTS.hook, STARTS.hook + FADE) : 0;
  const end = STARTS[AFTER[id]] + FADE;
  return u >= STARTS[id] && u < end ? ramp(u, STARTS[id], STARTS[id] + FADE) : 0;
}

/** The loop's clock round the seam: negative in the last seconds, so the hook is one motion across it. */
export const pOf = (t: number): number => {
  const u = wrap(t);
  return u > LOOP_S / 2 ? u - LOOP_S : u;
};
/** A wave with a whole number of cycles in the loop. */
export const cycle = (t: number, n: number, phase = 0): number => Math.sin((2 * Math.PI * n * wrap(t)) / LOOP_S + phase);

/** How hard the arcs crackle after a shock at `at`: a hit, then a fizz. */
export const zapAt = (t: number, at: number): number => (t < at - 0.02 ? 0 : Math.exp(-(t - at) * 3.2) * (0.75 + 0.25 * Math.sin((t - at) * 70)));

/** The arcs' zigzag changes 15 times a second. */
export const seedAt = (t: number): number => Math.floor(wrap(t) * 15);

// ---------------------------------------------------------------- the hook (frame 1)

/** The painted horse in frame 1: its chest at x, y; the water just under its knees. */
export const HOOK_HORSE = { x: 668, y: 913, scale: 0.9 } as const;
/** The painted horse in frame 1 (art/paintedHorse.ts): its near foreleg's front edge at the chin, its knees in the pool. */
export const HOOK_ART = { leg: 715, scale: 1.5 } as const;
/** The pool's surface where the eel and the horse's legs break it, in frame 1. */
export const HOOK_WATER = 1200;
/** The eel's chin on the near foreleg's front edge. */
export const CHIN: Pt = { x: 715, y: 1064 };
/** The eel's width in frame 1, px. */
export const EEL_W = 150;

export interface HookPose {
  /** Camera zoom about the chin. */
  readonly zoom: number;
  /** The rearing eel's spine, snout first, down into the water. */
  readonly eel: readonly Pt[];
  /** 0 .. 1: arcs crackling. */
  readonly zap: number;
  readonly startle: number;
  /** 0 .. 1: the extra eels up at "EELS". */
  readonly more: number;
  readonly seed: number;
}

/** The rearing eel's spine in frame 1: from the chin back and down to where it leaves the water. */
export function hookEel(sway: number): Pt[] {
  const s = sway * 10;
  return smoothPath([
    { x: CHIN.x - 10, y: CHIN.y - 8 }, { x: 629 + s * 0.3, y: 1036 }, { x: 539 + s, y: 1026 }, { x: 439 + s, y: 1040 }, { x: 343 + s * 0.7, y: 1082 }, { x: 275 + s * 0.4, y: 1146 }, { x: 240, y: 1226 }, { x: 234, y: 1320 },
  ], 10);
}

export function hookAt(t: number): HookPose {
  const p = pOf(t);
  // A slow push in across the seam: from the hook's return to the explorer.
  const zoom = lerp(1, 1.06, ramp(p, STARTS.hook - LOOP_S - 0.2, STARTS.explorer + 0.2));
  const pulse = 0.55 + 0.45 * Math.max(0, cycle(t, 15));
  const zap = Math.min(1, pulse + zapAt(p, EELS_AT));
  return {
    zoom,
    eel: hookEel(cycle(t, 6)),
    zap,
    startle: 0.4 + 0.6 * Math.max(0, cycle(t, 6, 1)),
    more: ramp(p, EELS_AT - 0.2, EELS_AT + 0.15) * (1 - ramp(p, STARTS.explorer, STARTS.explorer + FADE)),
    seed: seedAt(t),
  };
}

// ---------------------------------------------------------------- 1800: the explorer, the fishermen, the horses driven in

export interface ExplorerPose {
  /** 0 .. 1: the explorer stepped in from the left. */
  readonly explorer: number;
  readonly write: number;
  readonly fishermen: number;
  readonly wave: number;
  /** 0 .. 1: the horses' walk into the pool. */
  readonly drive: number;
  readonly backs: number;
  readonly blink: number;
}

export function explorerAt(t: number): ExplorerPose {
  const u = wrap(t);
  return {
    explorer: ramp(u, EXPLORER_AT - 0.3, EXPLORER_AT + 0.35),
    write: Math.max(0, u - EXPLORER_AT) / 4,
    fishermen: ramp(u, FISHERMEN_AT - 0.2, FISHERMEN_AT + 0.15),
    wave: 0.5 + 0.35 * Math.sin(u * 7),
    drive: ramp(u, DRIVE_AT - 0.1, EELS_POOL_AT + 0.6),
    backs: ramp(u, EELS_POOL_AT - 0.1, EELS_POOL_AT + 0.25),
    blink: Math.max(0, 1 - Math.abs(u - 6.3) / 0.1),
  };
}

// ---------------------------------------------------------------- the attack

export interface AttackPose {
  /** 0 the eels' heads up and still .. 1 up against the legs. */
  readonly rise: number;
  readonly zap: number;
  readonly seed: number;
}

export function attackAt(t: number): AttackPose {
  const u = wrap(t);
  const zap = Math.min(1, zapAt(u, ATTACKED_AT + 0.1) + SHOCKS.reduce((s, at) => s + zapAt(u, at), 0));
  return { rise: ramp(u, ATTACKED_AT - 0.08, ATTACKED_AT + 0.22), zap, seed: seedAt(t) };
}

// ---------------------------------------------------------------- the lab

/** The tank, the prop's plate over the water. */
export const TANK = { cx: 540, w: 800, top: 740, water: 850, floor: 1230 } as const;
export const PLATE = { x: 700, y: 800 } as const;

const SWIM: readonly Pt[] = [{ x: 712, y: 1000 }, { x: 640, y: 1012 }, { x: 560, y: 1000 }, { x: 480, y: 1024 }, { x: 400, y: 1010 }, { x: 320, y: 1030 }, { x: 240, y: 1016 }];
const LEAP: readonly Pt[] = [{ x: 654, y: 772 }, { x: 600, y: 790 }, { x: 556, y: 850 }, { x: 540, y: 940 }, { x: 560, y: 1040 }, { x: 470, y: 1110 }, { x: 360, y: 1090 }];

export interface LabPose {
  readonly leap: number;
  readonly eel: readonly Pt[];
  readonly rec: number;
  readonly zap: number;
  readonly seed: number;
  readonly scientist: number;
}

export function labAt(t: number): LabPose {
  const u = wrap(t);
  const leap = ramp(u, LEAPING_AT - 0.12, LEAPING_AT + 0.3);
  const swim = Math.sin(u * 5) * 8;
  const pts = SWIM.map((a, i) => {
    const b = LEAP[i]!;
    return { x: lerp(a.x, b.x, leap), y: lerp(a.y + swim * Math.sin(i * 1.3 + u * 4), b.y, leap) };
  });
  return {
    leap,
    eel: smoothPath(pts, 10),
    rec: ramp(u, FILMED_AT - 0.1, FILMED_AT + 0.05),
    zap: Math.min(1, leap * 0.35 * (0.6 + 0.4 * Math.sin(u * 40)) + zapAt(u, SHOCK_AT)),
    seed: seedAt(t),
    scientist: 1,
  };
}

// ---------------------------------------------------------------- the old book

export function taleAt(t: number): { readonly riffle: number; readonly stamp: number } {
  const u = wrap(t);
  const r = ramp(u, FOR_AT, YEARS_AT + 0.25) * 2;
  return { riffle: r >= 2 ? 0 : r % 1, stamp: ramp(u, TALL_AT - 0.12, TALL_AT + 0.1) };
}

/** The credit's opacity: small, in every frame. */
export const CREDIT_ALPHA = 0.75;

export { window01 };
