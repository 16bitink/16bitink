import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, curveAt, lerp, ramp, window01 } from '../short';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "A blue whale could never swallow you": one lunge takes in about 80 m³ of
 * water and krill (~80 tonnes, Goldbogen et al. 2011, J Exp Biol), comparable
 * to the whale's own body mass (Shadwick); but its throat is far too narrow
 * for a person, and of the whales only the sperm whale's throat is big
 * enough to (technically) swallow one (National Geographic). Told by a
 * narrator (words.ts), every beat a pure function of time over LOOP_S, a new
 * mood a sentence, cut on single frames (no crossfades):
 *
 *   0     "THIS mouth could fit a whole crowd of people…" (awe): frame 1, a
 *         painted blue whale mid-lunge, mouth wide, the throat pouch
 *         ballooned, a crowd of divers and swimmers floating in its mouth.
 *   2.5   "but it could NEVER swallow you." (teasing): a pointing hand slides
 *         in and picks out one swimmer: you.
 *   4.6   "One gulp of a blue whale takes in about eighty tons of water and
 *         krill," (wow): the whole whale lunges through a krill swarm, the
 *         pouch swells, a tag "≈80 tonnes · 88 US tons".
 *   8.6   "about as heavy as the whale itself!" (comic): the gulp on a
 *         balance against the whale; the beam settles level, "=".
 *  10.4   "But the throat behind it? Tiny." (letdown): close on the back of
 *         the mouth; the throat is a tiny hole, ringed; a diver bonks into it.
 *  12.6   "Made for krill the size of your finger." (small, funny): a krill
 *         next to a pointing finger, the same length.
 *  15.0   "Only ONE whale has a throat big enough for a person… the sperm
 *         whale!" (shock): a sperm whale looms out of the dark, mouth open,
 *         its wide throat ringed, a diver floating beside it; a flash on
 *         "sperm whale!".
 *  19.0   "So if you ever end up in a whale's mouth… pray it's" (sarcastic):
 *         back in the blue whale's mouth, close on the diver who prays, the
 *         camera easing out to frame 1 for the loop: "THIS mouth…".
 */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** n whole cycles per loop: anything driven by it loops seamlessly. */
export const cycles = (n: number, t: number): number => (2 * Math.PI * n * t) / LOOP_S;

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
  mouth: said('mouth'),
  crowd: said('crowd'),
  people: said('people…'),
  but: said('but'),
  never: said('NEVER'),
  swallow: said('swallow'),
  you: said('you.'),
  one: said('One'),
  gulp: said('gulp'),
  blue: said('blue'),
  eighty: said('eighty'),
  tons: said('tons'),
  water: said('water'),
  krill: said('krill,'),
  about2: said('about', 2),
  heavy: said('heavy'),
  whale2: said('whale', 2),
  itself: said('itself!'),
  But: said('But'),
  throat: said('throat'),
  behind: said('behind'),
  tiny: said('Tiny.'),
  made: said('Made'),
  krill2: said('krill'),
  size: said('size'),
  finger: said('finger.'),
  only: said('Only'),
  ONE: said('ONE'),
  throat2: said('throat', 2),
  person: said('person…'),
  sperm: said('sperm'),
  spermWhale: said('whale!'),
  so: said('So'),
  you2: said('you'),
  whales: said("whale's"),
  mouth2: said('mouth…'),
  pray: said('pray'),
} as const;

/** Each shot starts a beat before its first word. */
const LEAD = 0.08;
export const CUTS = {
  gulp: AT.one - LEAD,
  scale: AT.about2 - LEAD,
  throat: AT.But - LEAD,
  finger: AT.made - LEAD,
  sperm: AT.only - LEAD,
  pray: AT.so - LEAD,
} as const;

export type Scene = 'hook' | 'gulp' | 'scale' | 'throat' | 'finger' | 'sperm' | 'pray';

export function sceneAt(t: number): Scene {
  const u = wrap(t);
  if (u < CUTS.gulp) return 'hook';
  if (u < CUTS.scale) return 'gulp';
  if (u < CUTS.throat) return 'scale';
  if (u < CUTS.finger) return 'throat';
  if (u < CUTS.sperm) return 'finger';
  if (u < CUTS.pray) return 'sperm';
  return 'pray';
}

// ---------------------------------------------------------------- the painted blue whale (art/cut/lunge.png, image px)

/** Landmarks on the lunging whale's painting (art/cut/lunge.png, 1989 × 844, snout to the right). */
export const LUNGE = {
  /** The middle of the open mouth: frame 1 is framed on it. */
  mouth: { x: 1735, y: 255 },
  /** The corner of the mouth (the gape's hinge). */
  corner: { x: 1505, y: 291 },
  /** The throat: a small hole at the back of the mouth. */
  throat: { x: 1556, y: 274 },
  /** Where the krill go in. */
  gulpAt: { x: 1800, y: 250 },
  /** The lower lip, corner to tip: the lower jaw is drawn again over anything in the mouth below it. */
  lowerLip: [{ x: 1488, y: 293 }, { x: 1600, y: 322 }, { x: 1750, y: 362 }, { x: 1900, y: 401 }, { x: 1984, y: 424 }],
} as const;

/** Where a painted whale sits on screen: `at` (an image point) goes to screen (`sx`, `sy`), turned by `rot`, scaled by `k`. */
export interface Pose {
  readonly at: { readonly x: number; readonly y: number };
  readonly sx: number;
  readonly sy: number;
  readonly rot: number;
  readonly k: number;
}

/** Frame 1: the mouth big and centred, the whale lunging up to the right, the pouch filling the lower half. */
export const FRAME1: Pose = { at: LUNGE.mouth, sx: 560, sy: 720, rot: -0.36, k: 1.62 };

/** A slow sway (whole cycles a loop) so frame 1 is never quite still. */
const sway = (t: number): { x: number; y: number; r: number } => ({
  x: 6 * Math.sin(cycles(2, t)),
  y: 8 * Math.sin(cycles(3, t) + 0.6),
  r: 0.012 * Math.sin(cycles(2, t) + 1.3),
});

function withSway(p: Pose, t: number): Pose {
  const s = sway(t);
  return { ...p, sx: p.sx + s.x, sy: p.sy + s.y, rot: p.rot + s.r };
}

/** The hook: frame 1, pushing in a little; the push starts at rest so the seam is smooth. */
function hookPose(t: number): Pose {
  const push = ramp(t, 0, CUTS.gulp);
  return withSway({ ...FRAME1, k: FRAME1.k * (1 + 0.06 * push), sy: FRAME1.sy + 20 * push }, t);
}

/** The divers' crowd in the mouth: image px, the long side `len`, `flip` faces them the other way, `tilt` in rad. */
export interface Swimmer {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly len: number;
  readonly flip?: boolean;
  readonly tilt?: number;
  readonly phase: number;
}

export const CROWD: readonly Swimmer[] = [
  { key: 'stuck2', x: 1592, y: 282, len: 115, tilt: 0.2, phase: 0.2 },
  { key: 'teal', x: 1652, y: 224, len: 125, tilt: 0.3, phase: 1.1 },
  { key: 'snorkel', x: 1694, y: 298, len: 106, tilt: 0.34, phase: 2.0 },
  { key: 'orange', x: 1738, y: 178, len: 125, tilt: 0.2, phase: 2.9 },
  { key: 'pray', x: 1778, y: 290, len: 118, tilt: 0.36, phase: 3.7 },
  { key: 'blue', x: 1836, y: 204, len: 118, tilt: 0.36, phase: 4.4 },
  { key: 'stuck', x: 1842, y: 330, len: 110, flip: true, tilt: -0.12, phase: 5.2 },
  { key: 'teal2', x: 1902, y: 250, len: 116, flip: true, tilt: 0.05, phase: 0.7 },
  { key: 'snorkel2', x: 1932, y: 370, len: 96, tilt: 0.36, phase: 1.6 },
  { key: 'orange2', x: 1910, y: 122, len: 110, tilt: 0.45, phase: 2.5 },
];

/** "you": the swimmer the hand picks out. */
export const YOU = 'snorkel';
/** The diver who prays at the end. */
export const PRAYER = 'pray';

/** A swimmer's bob at loop time t (image px): whole cycles a loop. */
export function bobAt(s: Swimmer, t: number): { dx: number; dy: number; turn: number } {
  return {
    dx: 3 * Math.sin(cycles(3, t) + s.phase * 1.7),
    dy: 5 * Math.sin(cycles(4, t) + s.phase),
    turn: 0.05 * Math.sin(cycles(3, t) + s.phase * 2.3),
  };
}

/** The pointing hand on "NEVER swallow you": slides in from the left, points at "you", gone by the cut. */
export function handAt(t: number): number {
  const u = wrap(t);
  return u < CUTS.gulp ? ramp(u, AT.never - 0.1, AT.swallow + 0.15) : 0;
}

/** The sarcastic close-out: from close on the praying diver back to frame 1 by the loop point (at rest there). */
function prayPose(t: number): Pose {
  const prayer = CROWD.find((s) => s.key === PRAYER)!;
  const close: Pose = { at: { x: prayer.x, y: prayer.y - 6 }, sx: 540, sy: 720, rot: -0.36, k: 2.6 };
  const u = ramp(t, AT.mouth2 - 0.3, LOOP_S);
  return withSway({
    at: { x: lerp(close.at.x, FRAME1.at.x, u), y: lerp(close.at.y, FRAME1.at.y, u) },
    sx: lerp(close.sx, FRAME1.sx, u),
    sy: lerp(close.sy, FRAME1.sy, u),
    rot: FRAME1.rot,
    k: Math.exp(lerp(Math.log(close.k), Math.log(FRAME1.k), u)),
  }, t);
}

/** The whole whale for the gulp: smaller, the krill swarm ahead of its mouth. */
function gulpPose(t: number): Pose {
  const push = ramp(t, CUTS.gulp, CUTS.scale);
  const since = Math.max(0, t - AT.gulp);
  const jolt = t > AT.gulp ? 10 * Math.exp(-6 * since) * Math.sin(40 * since) : 0;
  return { at: { x: 1300, y: 420 }, sx: 250 + jolt, sy: 1030, rot: -0.28, k: 0.74 * (1 + 0.06 * push) };
}

/** Close on the back of the mouth: the throat. */
function throatPose(t: number): Pose {
  const zoom = curveAt([
    { t: CUTS.throat, at: 2.0 },
    { t: AT.throat, at: 2.2 },
    { t: AT.tiny - 0.02, at: 2.4, rate: 0 },
    { t: AT.tiny + 0.14, at: 2.9, rate: 0 },
    { t: CUTS.finger, at: 3.0 },
  ], t).at;
  return { at: LUNGE.throat, sx: 470, sy: 760, rot: -0.12, k: zoom };
}

/** Where the lunging whale sits at t (hook, gulp, throat and pray shots). */
export function lungePoseAt(t: number): Pose {
  const u = wrap(t);
  const s = sceneAt(u);
  if (s === 'gulp') return gulpPose(u);
  if (s === 'throat') return throatPose(u);
  if (s === 'pray') return prayPose(u);
  return hookPose(u);
}

/** How full the pouch is: 1 = ballooned (the painting), less = squashed toward the lower lip. */
export function pouchAt(t: number): number {
  const u = wrap(t);
  if (sceneAt(u) !== 'gulp') return 1;
  return lerp(0.42, 1, ramp(u, AT.gulp - 0.1, AT.tons + 0.2));
}

/** The krill swarm being swallowed: 0 all ahead of the mouth, 1 all in. */
export function swallowAt(t: number): number {
  return ramp(wrap(t), AT.gulp - 0.2, AT.krill + 0.3);
}

/** The tonnage tag: pops on "eighty", stays to the cut. */
export function tagAt(t: number): { alpha: number; scale: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'gulp') return { alpha: 0, scale: 1 };
  const pop = ramp(u, AT.eighty - 0.05, AT.eighty + 0.18);
  const over = Math.max(0, u - (AT.eighty + 0.18));
  return { alpha: pop, scale: pop < 1 ? 0.6 + 0.4 * pop : 1 + 0.12 * Math.exp(-7 * over) * Math.cos(16 * over) };
}

// ---------------------------------------------------------------- the balance

/** The beam's tilt (rad, + = the whale's side down): it swings, then settles level on "itself!". */
export function beamAt(t: number): number {
  const u = wrap(t);
  if (sceneAt(u) !== 'scale') return 0;
  const d = u - CUTS.scale;
  const settle = 1 - ramp(u, AT.heavy, AT.itself + 0.05);
  return 0.2 * Math.cos(d * 7.5) * settle;
}

/** The "=" over the pivot, popping on "itself!". */
export function equalsAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'scale' ? ramp(u, AT.itself, AT.itself + 0.16) : 0;
}

/** How far the pans drop into frame (the balance lowers in from above at the cut). */
export function balanceDropAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'scale' ? 1 - ramp(u, CUTS.scale, CUTS.scale + 0.35) : 1;
}

// ---------------------------------------------------------------- the throat

/** The red ring round the throat, drawn on "throat". */
export function ringAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'throat' ? ramp(u, AT.throat - 0.05, AT.throat + 0.4) : 0;
}

/** The hole's size: it shrinks a little more on "Tiny." (the comic squeeze). */
export function holeAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'throat' ? lerp(1, 0.7, ramp(u, AT.tiny - 0.05, AT.tiny + 0.15)) : 1;
}

/**
 * The diver who tries the throat: swims in from the right, bonks his face on the hole on "Tiny.", squashes
 * and bounces back a little. `x` is his face's distance from the hole (image px), `squash` 0..1.
 */
export function bonkAt(t: number): { shown: boolean; x: number; squash: number; stars: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'throat') return { shown: false, x: 400, squash: 0, stars: 0 };
  const hit = AT.tiny + 0.02;
  if (u < hit) {
    const v = ramp(u, AT.behind - 0.1, hit);
    return { shown: true, x: lerp(260, 0, v * v), squash: 0, stars: 0 };
  }
  const d = u - hit;
  return { shown: true, x: 18 * (1 - Math.exp(-9 * d)), squash: Math.exp(-10 * d), stars: window01(u, hit, CUTS.finger, 0.12) };
}

// ---------------------------------------------------------------- the finger

/** The krill on "krill", the finger on "your finger", the two end marks on "finger.". */
export function fingerAt(t: number): { krill: number; hand: number; marks: number; wiggle: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'finger') return { krill: 0, hand: 0, marks: 0, wiggle: 0 };
  return {
    krill: ramp(u, CUTS.finger, AT.krill2 + 0.2),
    hand: ramp(u, AT.size - 0.2, AT.finger),
    marks: ramp(u, AT.finger, AT.finger + 0.25),
    wiggle: Math.sin(u * 18),
  };
}

// ---------------------------------------------------------------- the sperm whale

/** The sperm whale's shot: how lit it is, the diver, the throat ring, the camera. */
export function spermAt(t: number): { light: number; diver: number; ring: number; k: number; flash: number; cx: number; cy: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'sperm') return { light: 0, diver: 0, ring: 0, k: 0.9, flash: 0, cx: 0, cy: 0 };
  const hit = AT.sperm - 0.04;
  const punch = ramp(u, hit, hit + 0.22);
  return {
    light: lerp(lerp(0.12, 0.42, ramp(u, CUTS.sperm, AT.person)), 1, punch),
    diver: ramp(u, AT.person - 0.1, AT.person + 0.25),
    ring: ramp(u, AT.throat2 - 0.05, AT.throat2 + 0.4) * (1 - ramp(u, hit, hit + 0.1)),
    k: lerp(0.86, 1.06, ramp(u, CUTS.sperm, hit)) + 0.18 * punch,
    flash: u >= hit ? Math.exp(-7 * (u - hit)) : 0,
    cx: lerp(0, -60, punch),
    cy: lerp(0, -30, punch),
  };
}

// ---------------------------------------------------------------- the mood over each beat

export interface Mood {
  /** Warm soft-light wash (teasing, comic). */
  readonly warm: number;
  /** Cool soft-light wash (awe). */
  readonly cool: number;
  /** Darkness (the sperm whale's approach). */
  readonly dark: number;
  /** A white flash (the payoffs). */
  readonly flash: number;
  /** Violet, a little greyed (sarcastic). */
  readonly wry: number;
}

/** Frame 1's mood: cool awe. The last beat eases back to it by the loop point. */
const AWE: Mood = { warm: 0, cool: 0.22, dark: 0, flash: 0, wry: 0 };

export function moodAt(t: number): Mood {
  const u = wrap(t);
  const s = sceneAt(u);
  const pop = (at: number, k = 0.5): number => (u >= at ? k * Math.exp(-9 * (u - at)) : 0);
  switch (s) {
    case 'hook': {
      const tease = ramp(u, AT.but, AT.never + 0.2);
      return { ...AWE, cool: AWE.cool * (1 - tease), warm: 0.24 * tease, flash: pop(AT.you, 0.18) };
    }
    case 'gulp':
      return { warm: 0, cool: 0.12, dark: 0, flash: pop(AT.eighty, 0.2), wry: 0 };
    case 'scale':
      return { warm: 0.1, cool: 0.05, dark: 0, flash: pop(AT.itself, 0.16), wry: 0 };
    case 'throat':
      return { warm: 0.3, cool: 0, dark: 0.18, flash: pop(AT.tiny, 0.16), wry: 0 };
    case 'finger':
      return { warm: 0.12, cool: 0, dark: 0, flash: 0, wry: 0 };
    case 'sperm': {
      const sp = spermAt(u);
      return { warm: 0, cool: 0.15, dark: 0.6 * (1 - sp.light), flash: 0.85 * sp.flash, wry: 0 };
    }
    default: {
      const back = ramp(u, AT.mouth2 - 0.3, LOOP_S);
      return { warm: 0, cool: AWE.cool * back, dark: 0, flash: 0, wry: 0.3 * clamp01(1 - back) };
    }
  }
}
