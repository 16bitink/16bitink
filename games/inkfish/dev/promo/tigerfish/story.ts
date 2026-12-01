import type { Pt } from '../../../src/art/pen';
import { clamp01, lerp, ramp, smooth, window01 } from '../short';
import { BIRD_AT, birdPoint, type BirdPose } from './art/swallow';
import { fishPoint, mouthOf, type FishPose } from './art/tigerfish';
import { LOOP_S, wordAt } from './words';

/**
 * The choreography of "this fish hunts birds in the air", every beat a pure
 * function of loop time, timed from the narrator's words (words.ts):
 *
 * - hook (0 – 2.45 s): close on the lake, the tigerfish out of the water at
 *   the top of its leap, a barn swallow held in its jaws, spray falling.
 * - lake (– 6.62): wide and cool: swallows skimming low over the water,
 *   "South Africa" over the hills; a dark shape under the water on
 *   "tigerfish".
 * - leap (– 9.1): close again: the swallow flying, the fish LAUNCHES (a
 *   splash and a flash), grabs it ("!"), and falls back into the lake with
 *   it in a second splash.
 * - film (– 12.45): the bank: a camera on its tripod, two scientists, the
 *   video frame with its REC dot replaying the leap; "FIRST" stamped on it.
 * - tally (– 15.6): a notebook page: catch marks filling as the count climbs
 *   to 300, then 15 suns for the days.
 * - swerve (– 18.2): close: a swallow skims low; on "Bad idea" it swerves up
 *   with a startled "!".
 * - back (– 19.5): the water darkens, the fish's shadow rises "down there"
 *   and bursts out, catching the swallow, into frame 1's pose.
 */

export { LOOP_S };

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

export const AT = {
  air: wordAt('AIR'),
  swallows: wordAt('Swallows'),
  lake: wordAt('lake'),
  south: wordAt('South'),
  tigerfish: wordAt('tigerfish'),
  launches: wordAt('LAUNCHES'),
  grabs: wordAt('grabs'),
  mid: wordAt('mid-flight'),
  y2014: wordAt('2014'),
  scientists: wordAt('scientists'),
  filmed: wordAt('filmed'),
  first: wordAt('first'),
  counted: wordAt('counted'),
  n300: wordAt('300'),
  catches: wordAt('catches'),
  days: wordAt('15'),
  flying: wordAt('Flying'),
  bad: wordAt('Bad'),
  because: wordAt('Because'),
  down: wordAt('down'),
} as const;

export type ShotName = 'hook' | 'lake' | 'leap' | 'film' | 'tally' | 'swerve' | 'back';

/** Where each shot starts: hard cuts, one frame to the next, never a crossfade between two drawings. */
export const CUTS = {
  lake: 2.45,
  leap: 6.62,
  film: 9.1,
  tally: 12.45,
  swerve: 15.6,
  back: 18.2,
} as const;

export function shotAt(t: number): ShotName {
  const u = wrap(t);
  if (u < CUTS.lake) return 'hook';
  if (u < CUTS.leap) return 'lake';
  if (u < CUTS.film) return 'leap';
  if (u < CUTS.tally) return 'film';
  if (u < CUTS.swerve) return 'tally';
  if (u < CUTS.back) return 'swerve';
  return 'back';
}

// ---------------------------------------------------------------- the close stage

/** The lake's surface in the close shots, screen px. */
export const SURFACE_Y = 1340;

/** Frame 1: the fish at the top of its leap, nose up, the swallow in its jaws. */
export const F1: FishPose = { x: 500, y: 900, k: 0.95, tilt: 0.8, jaw: 0.34, sweep: 0.08, wet: 1 };
const JAW_OPEN = 0.78;
/** The way the fish rises: up through the water, a little to the right. */
const RISE: Pt = (() => {
  const v = { x: -0.33, y: 0.94 };
  const l = Math.hypot(v.x, v.y);
  return { x: v.x / l, y: v.y / l };
})();
/** How deep (px back along RISE from frame 1's pose) the fish waits before it bursts out. */
const LURK = 850;

/** The swallow held: its belly between the lips' tips, its back to the sky (the way out of the mouth), wings held up. */
export function heldBird(f: FishPose, spread = 1): BirdPose {
  const m = mouthOf(f);
  const k = 3.0;
  const sink = 9;
  const rot = Math.atan2(-m.out.x, -m.out.y);
  return {
    x: m.at.x + m.out.x * (BIRD_AT.belly.y - sink) * k,
    y: m.at.y + m.out.y * (BIRD_AT.belly.y - sink) * k,
    k, rot, face: -1, flap: Math.PI / 2, spread, fan: 0.8,
  };
}

/** The swallow's pose in frame 1. */
export const BIRD1 = heldBird(F1);

/** The fish `off` px back down the rise from frame 1's pose, jaw and tail as given. */
const risen = (off: number, jaw: number, sweep: number, wet: number): FishPose => ({ ...F1, x: F1.x + RISE.x * off, y: F1.y + RISE.y * off, jaw, sweep, wet });

/** A burst from LURK to frame 1's pose between `t0` and `t1`, the jaws snapping shut at the end. */
function burst(t: number, t0: number, t1: number): FishPose {
  const u = clamp01((t - t0) / (t1 - t0));
  const off = LURK * (1 - u) ** 2;
  const snap = ramp(t, t1 - 0.14, t1 - 0.02);
  const jaw = lerp(lerp(0.2, JAW_OPEN, ramp(u, 0, 0.35)), F1.jaw, snap);
  const sweep = F1.sweep + 0.35 * Math.sin(u * Math.PI * 5) * (1 - u);
  return risen(off, jaw, sweep, 1);
}

/** The hook: from frame 1's pose, easing on up the last little way to the top of the leap. */
function hookFish(t: number): FishPose {
  const v = smooth(clamp01(t / CUTS.lake));
  const f = risen(-46 * v, F1.jaw, F1.sweep + 0.05 * Math.sin(v * Math.PI), 1);
  return { ...f, tilt: F1.tilt - 0.06 * v };
}

/** The leap's burst; the catch, hanging at the top of the leap through "mid-flight"; then the fall back into the lake, nose down. */
const LEAP = { t0: CUTS.leap, t1: 7.84, fall0: 8.5, fall1: 9.1 } as const;
function leapFish(t: number): FishPose {
  if (t < LEAP.t1) return burst(t, LEAP.t0, LEAP.t1);
  const h = smooth(clamp01((t - LEAP.t1) / (LEAP.fall0 - LEAP.t1)));
  const top = { ...risen(-40 * h, F1.jaw, F1.sweep, 1), tilt: F1.tilt - 0.06 * h };
  const v = clamp01((t - LEAP.fall0) / (LEAP.fall1 - LEAP.fall0));
  if (v <= 0) return top;
  return { ...top, x: top.x - 150 * v, y: top.y - 30 * v + 1080 * v * v, tilt: lerp(top.tilt, -0.9, smooth(v)), sweep: F1.sweep - 0.25 * Math.sin(v * Math.PI) };
}

/** The back beat: the fish lurking under the dark water ("down there"), then bursting out into frame 1. */
const BACK = { rise0: CUTS.back, t0: 18.92, t1: LOOP_S } as const;
function backFish(t: number): FishPose {
  if (t < BACK.t0) {
    const v = smooth(clamp01((t - BACK.rise0) / (BACK.t0 - BACK.rise0)));
    return risen(lerp(LURK + 420, LURK, v), 0.2, F1.sweep + 0.3 * Math.sin(t * 9), 0);
  }
  return burst(t, BACK.t0, BACK.t1);
}

/** The tigerfish on the close stage, or null when it isn't in the shot (or not yet). */
export function fishAt(t: number): FishPose | null {
  const u = wrap(t);
  switch (shotAt(u)) {
    case 'hook': return hookFish(u);
    case 'leap': return leapFish(u);
    case 'back': return backFish(u);
    case 'swerve': return null;
    default: return null;
  }
}

/** When the fish's snout and tail break the surface on the way up (for the splashes). */
function crossing(fish: (t: number) => FishPose, t0: number, t1: number, q: Pt, down = false): number {
  let prev = fishPoint(fish(t0), q).y;
  for (let t = t0; t <= t1; t += 0.002) {
    const y = fishPoint(fish(t), q).y;
    if (down ? prev < SURFACE_Y && y >= SURFACE_Y : prev > SURFACE_Y && y <= SURFACE_Y) return t;
    prev = y;
  }
  return t1;
}
const SNOUT: Pt = { x: 500, y: 12 };
const TAIL: Pt = { x: -420, y: 0 };

export interface SplashEvent { readonly at: number; readonly x: number; readonly size: number; readonly seed: number }

/** Every splash: out on the leap (snout, then tail), back in on the fall, out on the back beat. */
export const SPLASHES: readonly SplashEvent[] = (() => {
  const make = (fish: (t: number) => FishPose, at: number, q: Pt, size: number, seed: number): SplashEvent => ({ at, x: fishPoint(fish(at), q).x, size, seed });
  const leapOut = crossing(leapFish, LEAP.t0, LEAP.t1, SNOUT);
  const leapTail = crossing(leapFish, LEAP.t0, LEAP.t1, TAIL);
  const fallIn = crossing(leapFish, LEAP.fall0, LEAP.fall1, SNOUT, true);
  const backOut = crossing(backFish, BACK.t0, BACK.t1, SNOUT);
  const backTail = crossing(backFish, BACK.t0, BACK.t1 - 1e-4, TAIL);
  return [
    make(leapFish, leapOut, SNOUT, 1.1, 11),
    make(leapFish, leapTail, TAIL, 0.8, 23),
    make(leapFish, fallIn, SNOUT, 1.3, 37),
    make(backFish, backOut, SNOUT, 1.1, 11),
    { ...make(backFish, backTail, TAIL, 0.8, 23), at: backTail },
  ];
})();

/** Seconds since a splash began at loop time t (it carries on over the loop point), or -1. */
export function splashAge(s: SplashEvent, t: number): number {
  const u = wrap(t);
  for (const age of [u - s.at, u + LOOP_S - s.at]) if (age >= 0 && age < 1.6) return age;
  return -1;
}

/** Splashes that belong to the close shot on screen at t (none show through a cut to another place). */
export function splashesAt(t: number): readonly { readonly s: SplashEvent; readonly age: number }[] {
  const shot = shotAt(t);
  if (shot === 'lake' || shot === 'film' || shot === 'tally' || shot === 'swerve') return [];
  return SPLASHES.map((s) => ({ s, age: splashAge(s, t) })).filter((x) => x.age >= 0 && !(shot === 'leap' && x.s.at > CUTS.back));
}

// ---------------------------------------------------------------- the swallow on the close stage

/** Flying: wings beating ~9 times a second. */
const beat = (t: number): number => t * 2 * Math.PI * 9;

/** The swallow on the close stage (with whether the fish's mouth holds it), or null. */
export function birdAt(t: number): { readonly bird: BirdPose; readonly held: boolean } | null {
  const u = wrap(t);
  const shot = shotAt(u);
  const fish = fishAt(u);
  if (shot === 'hook' && fish) return { bird: { ...heldBird(fish), flap: Math.PI / 2 + 0.06 * Math.sin(u * 40) }, held: true };
  if (shot === 'leap' && fish) {
    if (u >= LEAP.t1 - 0.06) return { bird: heldBird(fish, ramp(u, LEAP.t1 - 0.06, LEAP.t1)), held: true };
    // Flying left over the water where it will be caught, bobbing; the bob dies away before the catch.
    const calm = 1 - ramp(u, LEAP.t1 - 0.5, LEAP.t1 - 0.1);
    const bob = 14 * Math.sin(u * 7) * calm;
    return { bird: { ...BIRD1, x: BIRD1.x + 120 * (1 - ramp(u, CUTS.leap, LEAP.t1 - 0.1)), y: BIRD1.y + bob, rot: lerp(-0.15, BIRD1.rot, ramp(u, LEAP.t1 - 0.6, LEAP.t1 - 0.06)), flap: beat(u), spread: 0, fan: 0.4 }, held: false };
  }
  if (shot === 'swerve' || shot === 'back') {
    if (shot === 'back' && u >= BACK.t1 - 0.06) return { bird: heldBird(fish!, ramp(u, BACK.t1 - 0.06, BACK.t1)), held: true };
    return { bird: swervingBird(u), held: false };
  }
  return null;
}

/** The swallow skimming in from the right, low over the water; swerving up on "Bad idea"; then gliding on to where it will be caught. */
function swervingBird(t: number): BirdPose {
  const skim = ramp(t, CUTS.swerve, AT.bad);
  const up = ramp(t, AT.bad, AT.bad + 0.45);
  const glide = ramp(t, AT.bad + 0.5, BACK.t1 - 0.12);
  const x0 = lerp(1250, 640, skim);
  const y0 = 1030 + 10 * Math.sin(t * 6);
  const x1 = lerp(x0, 560, up);
  const y1 = lerp(y0, 690, up);
  const x = lerp(x1, BIRD1.x, glide);
  const y = lerp(y1, BIRD1.y, glide);
  // Nose up as it swerves (negative turn faces up for a bird facing left), level again, then up to the catch.
  const rot = lerp(lerp(-0.05, -0.75, window01(t, AT.bad, AT.bad + 0.7, 0.25)), BIRD1.rot, ramp(t, BACK.t1 - 0.55, BACK.t1 - 0.1));
  return { x, y, k: 3.0, rot, face: -1, flap: beat(t), spread: 0, fan: lerp(0.3, 0.8, up) };
}

/** The startled "!" over the swallow: once as the fish comes for it on the leap, and on "Bad idea". */
export function bangAt(t: number): { readonly alpha: number; readonly at: Pt } {
  const u = wrap(t);
  const b = birdAt(u);
  const alpha = Math.max(window01(u, 7.25, LEAP.t1 - 0.04, 0.08), window01(u, AT.bad, AT.bad + 0.8, 0.08));
  if (!b || alpha <= 0) return { alpha: 0, at: { x: 0, y: 0 } };
  const head = birdPoint(b.bird, { x: 30, y: -20 });
  return { alpha, at: { x: head.x, y: head.y - 70 } };
}

// ---------------------------------------------------------------- the wide lake

export const LAKE_HORIZON = 720;

/** Three swallows skimming low, left across the water; each dips to touch it once. */
export function lakeBirdsAt(t: number): readonly BirdPose[] {
  const u = wrap(t);
  const span = CUTS.leap - CUTS.lake;
  return [
    { x0: 1240, y: 880, k: 1.3, speed: 300, phase: 0 },
    { x0: 980, y: 1000, k: 1.6, speed: 260, phase: 1.7 },
    { x0: 1500, y: 950, k: 1.15, speed: 340, phase: 3.1 },
  ].map((b) => {
    const s = (u - CUTS.lake) / span;
    const dip = Math.max(0, Math.sin(s * Math.PI * 2 + b.phase)) ** 6;
    return { x: b.x0 - b.speed * (u - CUTS.lake), y: b.y + 28 * dip, k: b.k, rot: 0.08 * dip, face: -1 as const, flap: beat(u) + b.phase, spread: 0, fan: 0.4 };
  });
}

/** The tigerfish's dark shape under the lake on "tigerfish", coming up under the nearest swallow. */
export function lakeShadowAt(t: number): { readonly fish: FishPose; readonly alpha: number } {
  const u = wrap(t);
  const alpha = 0.55 * ramp(u, AT.tigerfish - 0.25, AT.tigerfish + 0.1) * (shotAt(u) === 'lake' ? 1 : 0);
  const v = ramp(u, AT.tigerfish - 0.25, CUTS.leap);
  return { fish: { x: lerp(640, 520, v), y: lerp(1120, 1080, v), k: 0.3, tilt: 0.12, jaw: 0, sweep: 0.3 * Math.sin(u * 8), wet: 0 }, alpha };
}

// ---------------------------------------------------------------- labels and panels

export const placeAt = (t: number): number => window01(wrap(t), AT.south, CUTS.leap, 0.2);
export const fishTagAt = (t: number): number => window01(wrap(t), AT.tigerfish, CUTS.leap, 0.15);

/** The camera beat: the video frame pops up, REC on "filmed" (blinking), "FIRST" stamped on "first". */
export function filmAt(t: number): { readonly pop: number; readonly rec: number; readonly stamp: number; readonly replay: number } {
  const u = wrap(t);
  const on = shotAt(u) === 'film';
  const pop = on ? ramp(u, CUTS.film + 0.05, CUTS.film + 0.35) : 0;
  const rec = on && u >= AT.filmed ? (Math.floor((u - AT.filmed) * 2.5) % 2 === 0 ? 1 : 0.25) : 0;
  const stamp = on ? ramp(u, AT.first, AT.first + 0.18) : 0;
  // The replay inside the frame: the fish rising to the catch, looped.
  const replay = 7.0 + (((u - CUTS.film) % 1.2) + 1.2) % 1.2;
  return { pop, rec, stamp, replay };
}

/** The tally beat: the page, the count (0 → 300), the catch marks (one per five), the word "catches", the 15 days. */
export function tallyAt(t: number): { readonly page: number; readonly count: number; readonly marks: number; readonly catches: number; readonly days: number } {
  const u = wrap(t);
  if (shotAt(u) !== 'tally') return { page: 0, count: 0, marks: 0, catches: 0, days: 0 };
  const climb = ramp(u, AT.counted, AT.n300 + 0.5);
  const count = Math.round(300 * climb);
  return {
    page: ramp(u, CUTS.tally, CUTS.tally + 0.25),
    count,
    marks: 60 * clamp01((u - AT.counted) / (AT.n300 + 0.5 - AT.counted)),
    catches: ramp(u, AT.catches, AT.catches + 0.15),
    days: 15 * clamp01((u - AT.days) / 0.7),
  };
}

// ---------------------------------------------------------------- mood

export interface Mood {
  /** Golden light. */
  readonly warm: number;
  /** Cool, nervous blue-grey. */
  readonly cool: number;
  /** Dark edges. */
  readonly vignette: number;
  /** Dark water ("down there"). */
  readonly dark: number;
}

const MOODS: Readonly<Record<ShotName, Mood>> = {
  hook: { warm: 0.3, cool: 0, vignette: 0.2, dark: 0 },
  lake: { warm: 0, cool: 0.75, vignette: 0.5, dark: 0 },
  leap: { warm: 0.35, cool: 0, vignette: 0.1, dark: 0 },
  film: { warm: 0.25, cool: 0, vignette: 0.1, dark: 0 },
  tally: { warm: 0.15, cool: 0, vignette: 0.15, dark: 0 },
  swerve: { warm: 0.2, cool: 0.1, vignette: 0.2, dark: 0 },
  back: { warm: 0.1, cool: 0.2, vignette: 0.55, dark: 1 },
};

/** The mood at t: one per shot; the back beat's dark water lifts into the hook's gold as the fish bursts out. */
export function moodAt(t: number): Mood {
  const u = wrap(t);
  const shot = shotAt(u);
  if (shot !== 'back') return MOODS[shot];
  const [a, b] = [MOODS.back, MOODS.hook];
  const v = ramp(u, BACK.t0, BACK.t1);
  const into = ramp(u, CUTS.back, CUTS.back + 0.35);
  const from = MOODS.swerve;
  const mix = (k: keyof Mood): number => lerp(lerp(from[k], a[k], into), b[k], v);
  return { warm: mix('warm'), cool: mix('cool'), vignette: mix('vignette'), dark: mix('dark') };
}

/** A white flash as the fish LAUNCHES. */
export function flashAt(t: number): number {
  const u = wrap(t);
  const out = SPLASHES[0]!.at;
  return u >= out && u < out + 0.3 ? 0.7 * (1 - (u - out) / 0.3) : 0;
}

/** Line-boil step (8 per second). */
export const boilAt = (t: number): number => Math.floor(wrap(t) * 8);

/** Whether the swallow is drawn only where the fish's mouth lets it show: while held, and in the last moment of each burst as the jaws close round it. */
export function birdInMouthAt(t: number): boolean {
  const u = wrap(t);
  const b = birdAt(u);
  if (!b || !fishAt(u)) return false;
  return b.held || (u > LEAP.t1 - 0.25 && u < LEAP.t1) || u > BACK.t1 - 0.25;
}
