import { BOIL_FPS } from '../../../src/art/textures';
import { curveAt, type Key, ramp, window01 } from '../short';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "14 Orcas vs The Biggest Animal That Ever Lived": Bremer Bay, Western
 * Australia, March 2019. About 14 orcas attacked an adult blue whale and
 * killed it, the first of three kills documented by Totterdell et al. (2022,
 * Marine Mammal Science; Flinders University release). One orca lunged into
 * the whale's mouth, "presumably to feed on the tongue", and about 50 orcas
 * fed afterwards. The death is implied, never shown; no blood anywhere.
 *
 * Every beat is a function of video time t (seconds) over a loop of LOOP_S,
 * timed to the narrator's words (words.ts). One scene at a time, cut on single
 * frames:
 *
 *   0     "FOURTEEN orcas!": frame 1, the blue whale side on, filling the
 *         frame on a rising diagonal, a pack of orcas swarming its head, flank
 *         and tail (dramatic)
 *   1.9   "Against the biggest animal that ever lived.": the camera pulls back
 *         along the enormous body, the water darkening (dread)
 *   4.6   "Off Bremer Bay, Australia, in 2019,": the surface by the granite
 *         headlands, fins far out in the bay, a little map card with a pin
 *         and "2019" (curious documentary)
 *   7.2   "a pack of killer whales chased down an adult blue whale…": under
 *         water, wide, the whale fleeing left, the pack on its tail (chase)
 *   10.2  "the first kill scientists had EVER confirmed!": the research boat
 *         above, the hunt far below; a camera flash, the amazed scientist in
 *         a cut-in, a red "FIRST EVER" stamp (shock)
 *   13.4  "One orca swam right into its mouth, presumably for the tongue.":
 *         the whale's open mouth, one orca nosing in head first, the tongue
 *         lighting up (comic, clean)
 *   17.0  "Then about FIFTY orcas came to dinner!": the sea filling with fifty
 *         orcas from every side, a dinner bell (wild)
 *   19.4  "Biggest animal on Earth…": frame 1's whale alone in golden light,
 *         a little Earth over it (sarcastic)
 *   21.0  "and it was up against": the pack slides back in round it into
 *         frame 1 (soft) → "FOURTEEN orcas!"
 */

/** The line boil steps at the game's 8 a second: 180 steps, 60 whole cycles a loop. */
export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;

/** Time folded into the loop. */
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** Whole cycles a loop, as a phase in radians: wiggles that are where they were at the seam. */
export const cycles = (n: number, t: number): number => (2 * Math.PI * n * t) / LOOP_S;

/** When a word of the voiceover begins (`nth` for a word said more than once). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start / TEMPO;
}
/** When a word ends. */
export function endOf(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.end / TEMPO;
}

/** The moments the picture is timed to. */
export const AT = {
  fourteen: said('FOURTEEN'),
  orcas: said('orcas!'),
  against: said('Against'),
  biggest: said('biggest'),
  lived: said('lived.'),
  off: said('Off'),
  bremer: said('Bremer'),
  australia: said('Australia,'),
  year: said('2019,'),
  pack: said('pack'),
  killer: said('killer'),
  chased: said('chased'),
  adult: said('adult'),
  blue: said('blue'),
  first: said('first'),
  kill: said('kill'),
  scientists: said('scientists'),
  ever: said('EVER'),
  confirmed: said('confirmed!'),
  one: said('One'),
  orca: said('orca'),
  into: said('into'),
  mouth: said('mouth,'),
  presumably: said('presumably'),
  tongue: said('tongue.'),
  then: said('Then'),
  fifty: said('FIFTY'),
  orcas2: said('orcas'),
  came: said('came'),
  dinner: said('dinner!'),
  biggest2: said('Biggest'),
  earth: said('Earth…'),
  and: said('and'),
  upAgainst: said('against'),
} as const;

/** Where each shot begins (the cuts, on single frames). */
export const CUTS = {
  against: endOf('orcas!') + 0.12,
  coast: endOf('lived.') + 0.14,
  chase: endOf('2019,') + 0.03,
  boat: endOf('whale…') + 0.03,
  maw: endOf('confirmed!') + 0.45,
  dinner: endOf('tongue.') + 0.04,
  alone: endOf('dinner!') + 0.06,
  back: endOf('Earth…') + 0.03,
} as const;

export type ShotId = 'hook' | 'against' | 'coast' | 'chase' | 'boat' | 'maw' | 'dinner' | 'alone' | 'back';
export type SceneId = 'swarm' | 'coast' | 'chase' | 'boat' | 'maw' | 'dinner';

const ORDER: readonly ShotId[] = ['against', 'coast', 'chase', 'boat', 'maw', 'dinner', 'alone', 'back'];

export function shotAt(t: number): ShotId {
  const u = wrap(t);
  let shot: ShotId = 'hook';
  for (const id of ORDER) if (u >= CUTS[id as keyof typeof CUTS]) shot = id;
  return shot;
}

/** The scene each shot is drawn in: frame 1's swarm carries the hook, the pull-back, the whale alone and the return. */
export function sceneAt(t: number): SceneId {
  const s = shotAt(t);
  if (s === 'hook' || s === 'against' || s === 'alone' || s === 'back') return 'swarm';
  return s;
}

// ---------------------------------------------------------------- the swarm (frame 1, the pull-back, the whale alone, the return)

/** The swarm's camera: zoom about a scene point, which sits at the frame's (540, 860). */
export interface Cam {
  readonly zoom: number;
  readonly cx: number;
  readonly cy: number;
}
/** Frame 1's framing: the whole frame, 1:1. */
export const HOME: Cam = { zoom: 1, cx: 540, cy: 860 };
const PUSH = 0.008;
const HOOK_ZOOM: readonly Key[] = [{ t: 0, at: 1, rate: PUSH }, { t: CUTS.against, at: 1 + PUSH * CUTS.against, rate: PUSH }];
/** "Against the biggest animal…": pulling back and drifting down the body to its tail, so its length unrolls. */
const PULL_ZOOM: readonly Key[] = [{ t: CUTS.against, at: 1.05, rate: -0.05 }, { t: CUTS.coast, at: 0.66, rate: -0.04 }];
const PULL_CY: readonly Key[] = [{ t: CUTS.against, at: 820, rate: 20 }, { t: CUTS.coast, at: 960, rate: 30 }];
/** The whale alone: a little wider than frame 1, easing in to frame 1 as the pack slides back. */
const ALONE_ZOOM: readonly Key[] = [{ t: CUTS.alone, at: 0.86, rate: 0.02 }, { t: CUTS.back, at: 0.9, rate: 0.04 }, { t: LOOP_S, at: 1, rate: PUSH }];

export function camAt(t: number): Cam {
  const u = wrap(t);
  if (u < CUTS.against) return { ...HOME, zoom: curveAt(HOOK_ZOOM, u).at };
  if (u < CUTS.coast) return { zoom: curveAt(PULL_ZOOM, u).at, cx: 540 - 60 * ramp(u, CUTS.against, CUTS.coast), cy: curveAt(PULL_CY, u).at };
  return { ...HOME, zoom: curveAt(ALONE_ZOOM, u).at };
}

/** How far the pack is in place round the whale, 0 (all out of frame) .. 1: gone for the whale alone, sliding back for "and it was up against". */
export function packAt(t: number): number {
  const u = wrap(t);
  if (u < CUTS.alone) return 1;
  return ramp(u, CUTS.back - 0.25, LOOP_S);
}

/** One orca's own arrival, 0 .. 1: the pack slides in staggered, each easing to rest exactly at the loop point. */
export function arrivalOf(pack: number, stagger: number): number {
  if (pack >= 1) return 1;
  const s = Math.min(0.5, Math.max(0, stagger));
  const v = (pack - s) / (1 - s);
  return v <= 0 ? 0 : v * v * (3 - 2 * v);
}

/** The picture's mood washes, each 0 .. 1. */
export interface Mood {
  /** Dread: the pull-back darkens and cools. */
  readonly dread: number;
  /** Sarcastic: frame 1's whale alone in golden light. */
  readonly gold: number;
  /** A white camera flash ("confirmed!"). */
  readonly flash: number;
}

export function moodAt(t: number): Mood {
  const u = wrap(t);
  const dread = sceneAt(u) === 'swarm' ? ramp(u, CUTS.against, AT.lived) * (u < CUTS.coast ? 1 : 0) : 0;
  const gold = u >= CUTS.alone ? ramp(u, CUTS.alone, CUTS.alone + 0.25) * (1 - ramp(u, CUTS.back, LOOP_S - 0.2)) : 0;
  const s = u - AT.confirmed - 0.08;
  const flash = s < 0 || s > 0.4 ? 0 : (1 - s / 0.4) ** 2;
  return { dread, gold, flash };
}

/** The little Earth over the whale on "Earth…", 0 .. 1. */
export const earthAt = (t: number): number => window01(wrap(t), AT.earth - 0.08, CUTS.back + 0.25, 0.18);

// ---------------------------------------------------------------- the coast

/** The map card, 0 .. 1 (pops in on "Bremer"); "2019" on its own tag. */
export const mapAt = (t: number): number => window01(wrap(t), AT.bremer - 0.08, CUTS.chase, 0.16);
export const yearAt = (t: number): number => window01(wrap(t), AT.year - 0.06, CUTS.chase, 0.14);

// ---------------------------------------------------------------- the chase

/** The chase's progress, seconds into the shot; the pack closes in on the whale through it. */
export const chaseClock = (t: number): number => Math.max(0, wrap(t) - CUTS.chase);
/** "adult blue whale": a soft light picks the whale out, 0 .. 1. */
export const whaleLitAt = (t: number): number => window01(wrap(t), AT.adult - 0.1, CUTS.boat, 0.2);

// ---------------------------------------------------------------- the boat

/** The amazed scientist's cut-in, 0 .. 1 (slides up on "EVER"); the "FIRST EVER" stamp lands on "confirmed!". */
export const cutInAt = (t: number): number => window01(wrap(t), AT.ever - 0.15, CUTS.maw, 0.22);
export const stampAt = (t: number): number => {
  const u = wrap(t);
  return u < AT.confirmed || u >= CUTS.maw ? 0 : ramp(u, AT.confirmed, AT.confirmed + 0.12);
};
/** The camera on deck raised to the eye ("scientists") and its shutter. */
export const shutterAt = (t: number): number => {
  const u = wrap(t);
  for (const at of [AT.scientists + 0.1, AT.confirmed + 0.08]) {
    const s = u - at;
    if (s >= 0 && s < 0.15) return 1 - s / 0.15;
  }
  return 0;
};

// ---------------------------------------------------------------- the maw

/**
 * How far the orca is into the mouth, in orca lengths along its path: 0 its
 * head just inside the open front, below 0 still outside. It swims up on "One
 * orca", noses in on "into its mouth", and pushes on a little for the tongue.
 */
const DIVE: readonly Key[] = [
  { t: CUTS.maw, at: -1.1, rate: 0.5 },
  { t: AT.into, at: -0.15, rate: 0.55 },
  { t: AT.mouth + 0.3, at: 0.18, rate: 0.15 },
  { t: AT.tongue, at: 0.3, rate: 0.08 },
  { t: CUTS.dinner, at: 0.36, rate: 0.05 },
];
export const diveAt = (t: number): number => curveAt(DIVE, wrap(t)).at;
/** The whale's jaw, 0 shut .. 1 dropped: wide open, a twitch as the orca shoves in. */
export const gapeAt = (t: number): number => {
  const s = wrap(t) - AT.mouth;
  const twitch = s < 0 || s > 0.6 ? 0 : Math.sin((Math.PI * s) / 0.6) ** 2 * (1 - s / 0.6);
  return 0.78 - 0.06 * twitch;
};
/** The tongue lit up, 0 .. 1 ("tongue."). */
export const tongueGlowAt = (t: number): number => window01(wrap(t), AT.tongue - 0.25, CUTS.dinner + 0.1, 0.25);
/** The maw's camera: a little wide as the orca swims up, pushing in towards the tongue. */
export const mawZoomAt = (t: number): number => {
  const u = wrap(t);
  return 0.9 + 0.1 * ramp(u, CUTS.maw, AT.mouth) + 0.32 * ramp(u, AT.presumably, AT.tongue + 0.3);
};
export const tonguePushAt = (t: number): number => ramp(wrap(t), AT.presumably, AT.tongue + 0.3);

// ---------------------------------------------------------------- dinner

/** How many of the fifty orcas are in the picture at t (they stream in from "Then" to "dinner!"). */
export const DINNER_GUESTS = 50;
export function guestsAt(t: number): number {
  const u = wrap(t);
  if (u < CUTS.dinner || u >= CUTS.alone) return 0;
  return Math.min(DINNER_GUESTS, Math.round(4 + (DINNER_GUESTS - 4) * ramp(u, CUTS.dinner, AT.orcas2)));
}
/** The dinner bell, 0 .. 1 (rings on "dinner!"). */
export const bellAt = (t: number): number => window01(wrap(t), AT.dinner - 0.12, CUTS.alone, 0.12);
