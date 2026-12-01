import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, lerp, ramp, smooth, window01 } from '../short';
import type { PuffinPose } from './art/puffin';
import { GROUND_Y } from './art/scenery';
import { RECORD, USUAL } from './fringe';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "This puffin carried 62 fish in its beak": a puffin usually brings about ten
 * fish back at once (BirdLife); the British record is 62, 61 sand eels and one
 * rockling (Mike Harris, quoted by National Wildlife). It holds them between
 * its tongue and backward-pointing spines on the roof of its mouth. Told by a
 * narrator (words.ts), every beat a pure function of time over LOOP_S, a new
 * mood a sentence, cut on single frames (no crossfades):
 *
 *   0     "62 fish, in ONE beak!" (excited): frame 1, a big puffin side-on on
 *         a sea-cliff's edge, its bill crammed with a fringe of silver sand
 *         eels hanging out both sides.
 *   2.8   "A puffin usually carries about 10." (curious): further back, a neat
 *         load of ten, a "10" tag.
 *   5.0   "But the British record is 62!" (surprised): the tag becomes a
 *         counter with a rosette, rolling up to 62 as the eels pop in; the
 *         bill overflows.
 *   7.4   "Sixty-one sand eels… and one rockling, for variety." (chuckle):
 *         close on the fringe; a glint runs down the eels, then the one
 *         brown, barbeled rockling is ringed in red, "for variety", a wink.
 *  11.2   "It pins each fish with its tongue against tiny SPINES in its
 *         mouth," (curious): a clean diagram inset, the bill cut open: the
 *         tongue presses a fish up against a row of backward-pointing spines.
 *  14.7   "then catches the next one… without dropping the rest!" (dramatic):
 *         under water, flying with its wings, it snaps one more eel from a
 *         school, and the rest stay put.
 *  17.8   "And you can't carry four drinks without a tray." (sarcastic): two
 *         hands wobbling four glasses, drops flying; a tray, struck out.
 *  20.4   "Meanwhile, this puffin carried" (mischief): back to frame 1.
 */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** When a word of the voiceover begins, in voice.mp3. */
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

export const AT = {
  fish: said('fish,'),
  one: said('ONE'),
  beak: said('beak!'),
  a: said('A'),
  puffin: said('puffin'),
  usually: said('usually'),
  ten: said('10.'),
  but: said('But'),
  british: said('British'),
  record: said('record'),
  r62: said('62!'),
  sixtyOne: said('Sixty-one'),
  sand: said('sand'),
  eels: said('eels…'),
  and: said('and'),
  rockling: said('rockling,'),
  variety: said('variety.'),
  it: said('It'),
  pins: said('pins'),
  fish2: said('fish'),
  tongue: said('tongue'),
  against: said('against'),
  tiny: said('tiny'),
  spines: said('SPINES'),
  mouth: said('mouth,'),
  then: said('then'),
  catches: said('catches'),
  next: said('next'),
  without: said('without'),
  rest: said('rest!'),
  and2: said('And'),
  you: said('you'),
  carry: said('carry'),
  four: said('four'),
  drinks: said('drinks'),
  tray: said('tray.'),
  meanwhile: said('Meanwhile,'),
  this: said('this'),
  puffin2: said('puffin', 2),
  carried: said('carried'),
} as const;

/** The chuckle in the voice, before "Sixty-one" (silencedetect: 7.43–7.67 s). */
export const CHUCKLE_AT = 7.43;

// ---------------------------------------------------------------- shots

export type ShotName = 'hook' | 'ten' | 'record' | 'rockling' | 'spines' | 'dive' | 'drinks';
export type SceneId = 'cliff' | 'spines' | 'dive' | 'drinks';

export const CUTS = {
  ten: AT.a - 0.1,
  record: AT.but - 0.1,
  rockling: CHUCKLE_AT - 0.04,
  spines: AT.it - 0.1,
  dive: AT.then - 0.1,
  drinks: AT.and2 - 0.1,
  /** Back to frame 1. */
  hook: AT.meanwhile - 0.1,
} as const;

const ORDER: readonly Exclude<ShotName, 'hook'>[] = ['ten', 'record', 'rockling', 'spines', 'dive', 'drinks'];

export function shotAt(t: number): ShotName {
  const u = wrap(t);
  if (u >= CUTS.hook || u < CUTS.ten) return 'hook';
  let name: ShotName = 'ten';
  for (const n of ORDER) if (u >= CUTS[n]) name = n;
  return name;
}

export function sceneAt(t: number): SceneId {
  const s = shotAt(t);
  return s === 'spines' || s === 'dive' || s === 'drinks' ? s : 'cliff';
}

/** The hook's clock: runs through the loop point (negative before it), so the seam is one motion. */
export const hookClock = (t: number): number => {
  const u = wrap(t);
  return u >= CUTS.hook ? u - LOOP_S : u;
};

/** Seconds into the current shot (the hook's runs across the seam). */
export function shotClock(t: number): number {
  const u = wrap(t);
  const s = shotAt(u);
  return s === 'hook' ? hookClock(u) : u - CUTS[s];
}

// ---------------------------------------------------------------- the cliff

export interface Cam {
  readonly cx: number;
  readonly cy: number;
  readonly zoom: number;
}

/** The puffin on the cliff (world = frame 1's screen). */
export const PUFFIN = { x: 430, y: GROUND_Y, k: 2.85 } as const;

export function camAt(t: number): Cam {
  const u = wrap(t);
  const shot = shotAt(u);
  const s = shotClock(u);
  switch (shot) {
    case 'ten':
      return { cx: 620, cy: 890, zoom: 0.74 + 0.02 * ramp(s, 0, 2.2) };
    case 'record': {
      const punch = window01(u, AT.r62 - 0.05, AT.r62 + 0.5, 0.12);
      const shake = punch * 6 * Math.sin(u * 70);
      return { cx: 620 + shake, cy: 890, zoom: 0.76 + 0.04 * punch };
    }
    case 'rockling':
      return { cx: 760 + 20 * ramp(u, AT.and, AT.rockling + 0.3), cy: 690 + 20 * ramp(u, AT.and, AT.rockling + 0.3), zoom: 1.95 + 0.1 * ramp(u, CUTS.rockling, CUTS.spines) };
    default:
      // The hook: a slow push in, continuous through the loop point.
      return { cx: 540, cy: 960, zoom: 1 + 0.03 * ramp(s, CUTS.hook - LOOP_S, CUTS.ten) };
  }
}

/** How many fish are in the bill (a fraction pops the next one in). */
export function countAt(t: number): number {
  const u = wrap(t);
  const shot = shotAt(u);
  if (shot === 'ten') return USUAL;
  if (shot === 'record') {
    const from = AT.record;
    const to = AT.r62 + 0.45;
    if (u < from) return USUAL;
    const v = clamp01((u - from) / (to - from));
    return USUAL + (RECORD - USUAL) * (v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v)) + (v >= 1 ? 1 : 0);
  }
  return RECORD + 1;
}

/** The tag's number: "10", rolling to "62" (shown in the ten and record shots only). */
export function tagAt(t: number): { readonly alpha: number; readonly value: number; readonly scale: number; readonly medal: number } {
  const u = wrap(t);
  const shot = shotAt(u);
  if (shot === 'ten') {
    const a = ramp(u, AT.ten - 0.08, AT.ten + 0.12);
    return { alpha: a, value: USUAL, scale: 0.6 + 0.4 * a + 0.1 * Math.sin(Math.PI * a), medal: 0 };
  }
  if (shot === 'record') {
    const value = Math.min(RECORD, Math.floor(countAt(u)));
    const punch = window01(u, AT.r62 - 0.05, AT.r62 + 0.6, 0.15);
    return { alpha: 1, value, scale: 1 + 0.12 * ramp(u, AT.record, AT.r62) + 0.08 * punch, medal: ramp(u, AT.record - 0.05, AT.record + 0.2) };
  }
  return { alpha: 0, value: 0, scale: 1, medal: 0 };
}

/** The bill never quite shuts on its load: open just enough to grip the fish crosswise. */
export const GRIP_GAPE = 0.13;

/** The puffin's pose on the cliff: breathing, a head bob, the wink on "variety", the bill pushed open by the load. */
export function cliffPuffinAt(t: number): PuffinPose {
  const u = wrap(t);
  const c = hookClock(u);
  const n = Math.min(RECORD, countAt(u));
  const full = clamp01((n - USUAL) / (RECORD - USUAL));
  const jolt = shotAt(u) === 'record' ? 0.03 * Math.sin(u * 40) * clamp01(countAt(u) - USUAL) * (1 - full) : 0;
  const wink = window01(u, AT.variety - 0.02, endOf('variety.') + 0.15, 0.08);
  return {
    x: PUFFIN.x, y: PUFFIN.y, k: PUFFIN.k, turn: 0,
    head: { dx: 0, dy: 1.5 * Math.sin(c * 2.6), a: -0.02 + 0.025 * Math.sin(c * 1.4) + jolt },
    look: { gape: GRIP_GAPE + 0.05 * full + 0.012 * Math.sin(c * 3.1) * full, lid: wink },
    breath: 0.5 + 0.5 * Math.sin(c * 2.6),
    mode: 'stand',
    flap: 0,
  };
}

/** The rockling's red ring (0..1 drawn) and the "for variety" note. */
export const ringAt = (t: number): number => (shotAt(t) === 'rockling' ? ramp(wrap(t), AT.rockling - 0.1, AT.rockling + 0.35) : 0);
export const varietyAt = (t: number): number => (shotAt(t) === 'rockling' ? ramp(wrap(t), AT.variety - 0.15, AT.variety + 0.1) : 0);
/** The glint running down the sand eels on "sand eels". */
export const shineAt = (t: number): number => (shotAt(t) === 'rockling' ? clamp01((wrap(t) - AT.sand + 0.1) / 0.7) * (wrap(t) < AT.sand + 0.6 ? 1 : 0) : 0);

// ---------------------------------------------------------------- the diagram

/** The inset opening, the tongue pressing up, the spines lighting up, the labels. */
export function spinesAt(t: number): { readonly open: number; readonly press: number; readonly tongueLabel: number; readonly spinesLabel: number; readonly glow: number } {
  const u = wrap(t);
  if (shotAt(u) !== 'spines') return { open: 0, press: 0, tongueLabel: 0, spinesLabel: 0, glow: 0 };
  return {
    open: 0.4 + 0.6 * ramp(u, CUTS.spines, CUTS.spines + 0.2),
    press: ramp(u, AT.tongue - 0.1, AT.against + 0.1) * (1 - 0.15 * ramp(u, AT.mouth, CUTS.dive)),
    tongueLabel: ramp(u, AT.tongue - 0.05, AT.tongue + 0.2),
    spinesLabel: ramp(u, AT.spines - 0.08, AT.spines + 0.15),
    glow: window01(u, AT.tiny - 0.05, AT.mouth + 0.2, 0.15),
  };
}

// ---------------------------------------------------------------- the dive

export const DIVE_LOAD = 9;

/** The puffin flying under water, the snap at "catches", the eel it takes. */
export function diveAt(t: number): { readonly pose: PuffinPose; readonly count: number; readonly target: number; readonly drift: number } {
  const u = wrap(t);
  const s = u - CUTS.dive;
  const lunge = window01(u, AT.catches - 0.12, AT.catches + 0.35, 0.12);
  const snap = window01(u, AT.catches - 0.08, AT.catches + 0.22, 0.08);
  const flap = Math.sin(s * 7.5);
  const pose: PuffinPose = {
    x: 400 + 6 * s + 30 * lunge, y: 930 + 14 * Math.sin(s * 3.75), k: 2.2, turn: 0.98,
    head: { dx: 10 * lunge, dy: 4 * lunge, a: -0.92 + 0.05 * Math.sin(s * 3.75) + 0.22 * lunge },
    look: { gape: GRIP_GAPE + (0.3 - GRIP_GAPE) * snap, lid: 0, water: true },
    breath: 0.5, mode: 'swim', flap,
  };
  const target = ramp(u, AT.catches - 0.2, AT.catches + 0.12);
  return { pose, count: DIVE_LOAD + (u >= AT.catches + 0.12 ? 1 : 0), target, drift: s * 1.4 };
}

// ---------------------------------------------------------------- the drinks gag

export function drinksAt(t: number): { readonly wobble: number; readonly slosh: number; readonly tray: number; readonly strike: number; readonly drops: number; readonly cups: number } {
  const u = wrap(t);
  if (shotAt(u) !== 'drinks') return { wobble: 0, slosh: 0, tray: 0, strike: 0, drops: 0, cups: 0 };
  const s = u - CUTS.drinks;
  const panic = ramp(u, AT.carry, AT.drinks);
  return {
    wobble: (0.05 + 0.1 * panic) * Math.sin(s * 9),
    slosh: (0.1 + 0.25 * panic) * Math.sin(s * 9 - 0.8),
    tray: ramp(u, AT.tray - 0.15, AT.tray + 0.1),
    strike: ramp(u, AT.tray + 0.1, AT.tray + 0.35),
    drops: s,
    cups: smooth(clamp01((u - CUTS.drinks) / 0.2)),
  };
}

// ---------------------------------------------------------------- mood

/** Light over the picture: a flash on the record, warm for the wink and the gag, a cool hush in the diagram. */
export function moodAt(t: number): { readonly flash: number; readonly warm: number; readonly cool: number } {
  const u = wrap(t);
  return {
    flash: 0.5 * window01(u, AT.r62 - 0.02, AT.r62 + 0.3, 0.06),
    warm: 0.22 * (shotAt(u) === 'rockling' ? 1 : 0) + 0.18 * (shotAt(u) === 'drinks' ? 1 : 0),
    cool: 0.12 * (shotAt(u) === 'spines' ? 1 : 0),
  };
}

export const lerpPt = (a: { x: number; y: number }, b: { x: number; y: number }, v: number): { x: number; y: number } => ({ x: lerp(a.x, b.x, v), y: lerp(a.y, b.y, v) });
