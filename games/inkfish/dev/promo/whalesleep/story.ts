import { BOIL_FPS } from '../../../src/art/textures';
import { createRng } from '../../../src/logic/rng';
import { curveAt, type Key, lerp, ramp, window01 } from '../short';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "These giant whales are... ASLEEP": sperm whales nap hanging head-up in the
 * water, 10 to 15 minutes at a time (Miller et al. 2008, Current Biology,
 * "Stereotypical resting behavior of the sperm whale"); a research vessel
 * drifted into a resting group and the whales did not react until it touched
 * one. Told by a narrator (words.ts); every beat is a pure function of time
 * over LOOP_S, one world and one camera, a new mood every sentence:
 *
 *   0     "These giant whales are... ASLEEP." (amazed): frame 1, five sperm
 *         whales hanging head-up, eyes shut, rays from the surface, a tiny
 *         fish by the front whale's head for scale.
 *   2.6   "Standing up!" (playful): a punch-in on the front whale's shut
 *         eye, Z z z.
 *   3.7   "Scientists think sperm whales nap hanging straight up and down..."
 *         (calm dusk): pulled back to see a whole whale, a plumb line swings
 *         and settles beside them.
 *   7.0   "like huge pillars in the sea." (golden): the heads rise level, a
 *         stone beam settles on them, a measure beside them: 16 m / 52 ft.
 *   8.7   "Just ten or fifteen minutes at a time." (wry): a bubble with a
 *         clock, the hand sweeping 10 to 15 minutes.
 *  10.5   "A boat once drifted right up to them..." (bright): up at the
 *         surface, a little research boat drifts across, a gull on its roof.
 *  13.2   "and they didn't react," the hull passes over a whale, not a flinch.
 *  14.7   "until it bumped one!" (shock): the hull touches the front whale,
 *         flash, BONK, the eye pops open, bubbles.
 *  15.5   "Imagine THAT wake-up call!" (comic): close on the whale's face,
 *         jaw open, an alarm clock rattling.
 *  17.3   "So if you ever see a forest of whales out there..." (epic): pulled
 *         back to the whole forest of hanging whales.
 *  19.6   "don't worry," the camera pushes in to frame 1 for the loop.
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

export const AT = {
  these: said('These'),
  asleep: said('ASLEEP.'),
  standing: said('Standing'),
  up: said('up!'),
  scientists: said('Scientists'),
  sperm: said('sperm'),
  hanging: said('hanging'),
  straight: said('straight'),
  down: said('down…'),
  like: said('like'),
  huge: said('huge'),
  pillars: said('pillars'),
  just: said('Just'),
  ten: said('ten'),
  fifteen: said('fifteen'),
  minutes: said('minutes'),
  time: said('time.'),
  boat: said('boat'),
  drifted: said('drifted'),
  them: said('them…'),
  and: said('and'),
  react: said('react,'),
  until: said('until'),
  bumped: said('bumped'),
  one: said('one!'),
  imagine: said('Imagine'),
  that: said('THAT'),
  wake: said('wake-up'),
  call: said('call!'),
  so: said('So'),
  forest: said('forest'),
  there: said('there…'),
  dont: said("don't"),
  worry: said('worry,'),
} as const;

// ---------------------------------------------------------------- the world

/** World px: x across, y down, the surface at y = SURFACE; at the loop's first frame the camera is the identity. */
export const SURFACE = 70;

export interface Pt {
  readonly x: number;
  readonly y: number;
}

export interface Sleeper {
  readonly id: string;
  /** Where its snout hangs at frame 1. */
  readonly x: number;
  readonly y: number;
  /** World px per sprite px (the whale is about 2,950 sprite px long, flukes and all). */
  readonly k: number;
  /** +1 / -1: which side its back is on. */
  readonly flip: 1 | -1;
  /** Where its snout is in the level row of "pillars". */
  readonly rowY: number;
  readonly tier: 'front' | 'back' | 'mid' | 'far';
  readonly phase: number;
}

const front = (id: string, x: number, y: number, rowY: number, flip: 1 | -1, phase: number): Sleeper => ({ id, x, y, k: 0.6, flip, rowY, tier: 'front', phase });
const back = (id: string, x: number, y: number, rowY: number, flip: 1 | -1, phase: number): Sleeper => ({ id, x, y, k: 0.45, flip, rowY, tier: 'back', phase });

/** The three in front and the pair behind them: frame 1. */
export const A = front('A', 210, 470, 224, -1, 0.4);
export const B = front('B', 545, 600, 215, 1, 1.9);
export const C = front('C', 880, 430, 224, 1, 3.1);
export const D = back('D', 372, 300, 300, 1, 2.2);
export const E = back('E', 716, 262, 296, -1, 4.4);
export const FRONT: readonly Sleeper[] = [A, C, B];
export const BACK: readonly Sleeper[] = [D, E];

/** The forest: whales deeper and farther out, seen only in the pull-back (never at frame 1). */
export const FOREST: readonly Sleeper[] = (() => {
  const rng = createRng(20261219);
  const out: Sleeper[] = [];
  const row = (tier: 'mid' | 'far', k: number, count: number, x0: number, x1: number, y0: number, y1: number): void => {
    for (let i = 0; i < count; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5 + (rng() - 0.5) * 0.6)) / count;
      const y = y0 + rng() * (y1 - y0);
      const flip: 1 | -1 = rng() < 0.5 ? 1 : -1;
      const phase = rng() * 6;
      // Nothing right behind the front whales.
      if (tier === 'mid' && Math.abs(x - 545) < 520 && y < 1500) continue;
      out.push({ id: `${tier}${i}`, x, y, k, flip, rowY: y, tier, phase });
    }
  };
  row('far', 0.3, 15, -1500, 2650, 1750, 3300);
  row('mid', 0.4, 12, -1250, 2350, 200, 1500);
  return out;
})();

/** The forest fades in for the pull-back and out again as the camera pushes in. */
export const forestAt = (t: number): number => window01(wrap(t), 16.9, 20.9, 1.3);

/** The front whales leave their staggered places for a level row on "like huge pillars", and go back for the loop. */
const levelAt = (t: number): number => ramp(t, AT.like - 0.05, AT.pillars - 0.05) - ramp(t, 17.5, 20.5);

/** B drifts up toward the surface while the boat comes, is knocked back, and sinks again. */
export const BUMP_T = AT.bumped;
const RISE = 77;
const riseOf = (t: number): number => ramp(t, 10.6, BUMP_T) * RISE - ramp(t, BUMP_T + 0.7, 17.4) * RISE;

/** How far the bump knocks B: a jolt and a shake that dies away. */
export function joltAt(t: number): { readonly dx: number; readonly dy: number } {
  const u = wrap(t) - BUMP_T;
  if (u < 0 || u > 1.6) return { dx: 0, dy: 0 };
  return { dx: 16 * Math.exp(-3.6 * u) * Math.sin(u * 46), dy: 34 * Math.exp(-7 * u) };
}

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly k: number;
  readonly flip: 1 | -1;
}

/** Where a whale's snout is, and how it's turned (head up: a quarter turn, a slow sway). */
export function sleeperAt(s: Sleeper, t: number): Pose {
  const u = wrap(t);
  let y = lerp(s.y, s.rowY, s.tier === 'mid' || s.tier === 'far' ? 0 : levelAt(u));
  let x = s.x;
  if (s.id === 'B') {
    y += riseOf(u);
    const j = joltAt(u);
    x += j.dx;
    y += j.dy;
  }
  const sway = 0.022 * Math.sin(cycles(1, u) + s.phase) + 0.01 * Math.sin(cycles(3, u) + 2 * s.phase);
  return { x, y: y + 9 * Math.sin(cycles(2, u) + s.phase), rot: -Math.PI / 2 + sway, k: s.k, flip: s.flip };
}

/** A sprite point (the snout at 0, 0, the whale facing right) in world px. */
export function onWhale(p: Pose, lx: number, ly: number): Pt {
  const sx = lx * p.k;
  const sy = ly * p.k * p.flip;
  return { x: p.x + sx * Math.cos(p.rot) - sy * Math.sin(p.rot), y: p.y + sx * Math.sin(p.rot) + sy * Math.cos(p.rot) };
}

/** How open the eye is, 0 shut .. 1 wide: only B wakes. */
export function eyeAt(s: Sleeper, t: number): number {
  if (s.id !== 'B') return 0;
  const u = wrap(t);
  return u < BUMP_T ? 0 : ramp(u, BUMP_T, BUMP_T + 0.07) * (1 - ramp(u, 17.3, 18.1));
}

/** How wide B's jaw gapes in its shock (radians). */
export function jawAt(s: Sleeper, t: number): number {
  if (s.id !== 'B') return 0;
  const u = wrap(t);
  return 0.5 * ramp(u, BUMP_T + 0.12, BUMP_T + 0.3) * (1 - ramp(u, 16.9, 17.6));
}

/** How hard B's tail thrashes (px). */
export const wagAt = (t: number): number => {
  const u = wrap(t) - BUMP_T;
  return u < 0 || u > 1.8 ? 0 : 150 * Math.exp(-2.1 * u);
};

// ---------------------------------------------------------------- the camera

export interface View {
  /** World point at the middle of the screen. */
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

const ZOOM: readonly Key[] = [
  { t: 0, at: Math.log(1), rate: 0.012 },
  { t: 2.45, at: Math.log(1.05) },
  { t: 3.05, at: Math.log(1.72) },
  { t: 3.55, at: Math.log(1.82), rate: 0.05 },
  { t: 4.4, at: Math.log(0.62) },
  { t: 6.8, at: Math.log(0.6), rate: 0 },
  { t: 7.9, at: Math.log(0.72) },
  { t: 8.6, at: Math.log(0.72), rate: 0 },
  { t: 9.1, at: Math.log(1.4) },
  { t: 10.25, at: Math.log(1.45), rate: 0 },
  { t: 11.1, at: Math.log(0.9) },
  { t: 14.45, at: Math.log(0.9), rate: 0 },
  { t: 14.8, at: Math.log(1.0) },
  { t: 15.7, at: Math.log(1.55) },
  { t: 16.9, at: Math.log(1.6), rate: 0 },
  { t: 19.1, at: Math.log(0.33), rate: 0 },
  { t: 19.55, at: Math.log(0.33), rate: 0 },
  { t: 21, at: Math.log(1), rate: 0.012 },
];
const CX: readonly Key[] = [
  { t: 0, at: 540, rate: 0 },
  { t: 3.05, at: 585 },
  { t: 3.6, at: 585 },
  { t: 4.4, at: 545 },
  { t: 14.4, at: 545 },
  { t: 15.7, at: 580 },
  { t: 16.9, at: 580 },
  { t: 19.1, at: 540 },
  { t: 21, at: 540, rate: 0 },
];
const CY: readonly Key[] = [
  { t: 0, at: 960, rate: 0 },
  { t: 2.45, at: 960 },
  { t: 3.05, at: 1005 },
  { t: 3.6, at: 1005 },
  { t: 4.4, at: 1300 },
  { t: 6.8, at: 1300, rate: 0 },
  { t: 7.9, at: 1030 },
  { t: 8.6, at: 1030, rate: 0 },
  { t: 9.1, at: 700 },
  { t: 10.25, at: 700, rate: 0 },
  { t: 11.1, at: 300 },
  { t: 14.45, at: 300, rate: 0 },
  { t: 15.7, at: 660 },
  { t: 16.9, at: 660, rate: 0 },
  { t: 19.1, at: 1706 },
  { t: 19.55, at: 1706, rate: 0 },
  { t: 21, at: 960, rate: 0 },
];

export function cameraAt(t: number): View {
  const u = wrap(t);
  return { x: curveAt(CX, u).at, y: curveAt(CY, u).at, zoom: Math.exp(curveAt(ZOOM, u).at) };
}

/** Screen px for a world point. */
export function toScreen(v: View, p: Pt): Pt {
  return { x: 540 + (p.x - v.x) * v.zoom, y: 960 + (p.y - v.y) * v.zoom };
}

/** The camera's shake after the bump (screen px). */
export function shakeAt(t: number): Pt {
  const u = wrap(t) - BUMP_T;
  if (u < 0 || u > 1.2) return { x: 0, y: 0 };
  const decay = Math.exp(-4 * u);
  return { x: 14 * decay * Math.sin(u * 55), y: 18 * decay * Math.cos(u * 47) };
}

// ---------------------------------------------------------------- the moods

export interface Mood {
  /** A warm golden light over the picture. */
  readonly warm: number;
  /** A bright wash for the surface. */
  readonly bright: number;
  /** A dim, cold dusk. */
  readonly dusk: number;
  /** A white flash. */
  readonly flash: number;
}

export function moodAt(t: number): Mood {
  const u = wrap(t);
  const warm = Math.min(ramp(u, AT.like - 0.3, AT.pillars), 1 - ramp(u, AT.just - 0.2, AT.just + 0.3));
  const dusk = Math.min(ramp(u, 3.65, 4.1), 1 - ramp(u, AT.like - 0.4, AT.like));
  const bright = Math.min(ramp(u, 10.4, 11.2), 1 - ramp(u, BUMP_T - 0.1, BUMP_T));
  const since = u - BUMP_T;
  const flash = since < 0 || since > 0.4 ? 0 : 0.85 * (1 - ramp(since, 0, 0.4));
  return { warm: warm + 0.2 * ramp(u, 17.2, 18.2) * (1 - ramp(u, 19.6, 20.4)), bright, dusk, flash };
}

// ---------------------------------------------------------------- Z z z and bubbles

export const ZZZ_PERIOD_S = 3;

/** The sleepers' snores: three letters a whale rising from its head, looping every ZZZ_PERIOD_S. */
export function zzzAt(s: Sleeper, t: number, i: number): { readonly rise: number; readonly alpha: number; readonly letter: string } {
  const p = (((wrap(t) + s.phase * 0.5 + i) / ZZZ_PERIOD_S) % 1 + 1) % 1;
  return { rise: p, alpha: Math.min(ramp(p, 0, 0.15), 1 - ramp(p, 0.65, 1)), letter: ['z', 'Z', 'z'][i % 3]! };
}

/** Whether the snores show: only a whale with its eyes shut. */
export const snoringAt = (s: Sleeper, t: number): number => 1 - eyeAt(s, t);

export interface Bubble {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly alpha: number;
}

/** Small bubbles drifting up from every near whale's snout, and the burst when B is bumped. */
export function bubblesAt(t: number): Bubble[] {
  const u = wrap(t);
  const out: Bubble[] = [];
  for (const s of [...FRONT, ...BACK]) {
    const p = sleeperAt(s, u);
    for (let i = 0; i < 3; i++) {
      const q = (((u + s.phase + i) / 3) % 1 + 1) % 1;
      out.push({
        x: p.x + (i - 1) * 46 * s.k + 14 * Math.sin(q * 9 + i + s.phase),
        y: p.y - 24 - 340 * q,
        r: (7 + 6 * ((i + s.id.charCodeAt(0)) % 3)) * s.k * 1.5,
        alpha: 0.8 * Math.min(ramp(q, 0, 0.1), 1 - ramp(q, 0.7, 1)),
      });
    }
  }
  const since = u - BUMP_T;
  if (since > 0 && since < 2) {
    const p = sleeperAt(B, u);
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI / 2 + ((i % 9) - 4) * 0.28 + (i < 9 ? 0 : 0.12);
      const reach = (140 + 520 * (((i * 37) % 11) / 11)) * (1 - Math.exp(-3 * since));
      out.push({ x: p.x + Math.cos(a) * reach * 0.8, y: p.y - 20 + Math.sin(a) * reach, r: 11 + ((i * 7) % 5) * 7, alpha: 0.9 * (1 - ramp(since, 1.1, 2)) });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the tiny fish

/** The little fish by B's head: it scoots off when the whale is bumped, and comes back before the loop. */
export function fishAt(t: number): { readonly x: number; readonly y: number; readonly flip: number } {
  const u = wrap(t);
  const p = sleeperAt(B, u);
  const away = ramp(u, BUMP_T, BUMP_T + 0.35) - ramp(u, 18.2, 20.2);
  const bob = 9 * Math.sin(cycles(4, u)) + 6 * Math.sin(cycles(7, u) + 1);
  return { x: p.x + 8 + 10 * Math.sin(cycles(2, u)) - 830 * away, y: p.y + 320 + bob - 230 * away, flip: away > 0.05 && u < 17 ? -1 : 1 };
}

// ---------------------------------------------------------------- the plumb line (C)

/** The plumb bob: swings in at "hanging" and settles dead vertical by "straight up and down". */
export function plumbAt(t: number): { readonly show: number; readonly angle: number } {
  const u = wrap(t);
  const show = window01(u, AT.scientists + 0.2, AT.down + 0.3, 0.25);
  const since = Math.max(0, u - (AT.hanging - 0.15));
  return { show, angle: 0.7 * Math.exp(-2.4 * since) * Math.cos(since * 5.2) };
}

// ---------------------------------------------------------------- the beam and the measure (D)

export const BEAM_Y = 146;
export const BEAM_H = 62;

/** The stone beam that settles on the whales' heads on "pillars": 0 up out of sight .. 1 resting. */
export function beamAt(t: number): { readonly drop: number; readonly bounce: number; readonly alpha: number } {
  const u = wrap(t);
  const drop = ramp(u, AT.huge + 0.1, AT.pillars + 0.15);
  const since = u - (AT.pillars + 0.15);
  const bounce = since < 0 || since > 0.5 ? 0 : 9 * Math.exp(-9 * since) * Math.cos(since * 40);
  return { drop, bounce, alpha: 1 - ramp(u, AT.just - 0.15, AT.just + 0.25) };
}

/** The measure beside the colonnade: 16 m / 52 ft, from "huge". */
export function measureAt(t: number): number {
  const u = wrap(t);
  return Math.min(ramp(u, AT.huge - 0.1, AT.huge + 0.35), 1 - ramp(u, AT.just - 0.1, AT.just + 0.2));
}

// ---------------------------------------------------------------- the clock bubble (E)

export interface ClockLook {
  readonly pop: number;
  /** The minute hand, as minutes (0 to 15). */
  readonly minutes: number;
  /** The gold wedge from 10 to 15 minutes, 0 .. 1. */
  readonly wedge: number;
  readonly tag: number;
}

export function clockAt(t: number): ClockLook {
  const u = wrap(t);
  const pop = ramp(u, AT.just - 0.15, AT.just + 0.2) * (1 - ramp(u, AT.time + 0.42, AT.time + 0.7));
  const minutes = 10 * ramp(u, AT.just + 0.05, AT.ten + 0.1) + 5 * ramp(u, AT.fifteen + 0.05, AT.minutes + 0.25);
  return { pop, minutes, wedge: ramp(u, AT.fifteen - 0.25, AT.fifteen + 0.35), tag: ramp(u, AT.minutes - 0.05, AT.minutes + 0.2) * (1 - ramp(u, AT.time + 0.4, AT.time + 0.7)) };
}

// ---------------------------------------------------------------- the boat (F)

export const BOAT = { length: 520, draft: 62, bumpX: 270, startX: -360, startT: 10.4, driftAfter: 175 } as const;

export interface BoatLook {
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  /** The gull on the roof: 0 sitting .. 1 flung up. */
  readonly gull: number;
}

export function boatAt(t: number): BoatLook {
  const u = wrap(t);
  const since = u - BUMP_T;
  let x: number;
  if (u < BOAT.startT) x = 1500;
  else if (since < 0) x = lerp(BOAT.startX, BOAT.bumpX, (u - BOAT.startT) / (BUMP_T - BOAT.startT));
  else x = BOAT.bumpX - 36 * Math.exp(-4 * since) * Math.sin(since * 6.5) + BOAT.driftAfter * since * ramp(since, 0, 1.2);
  const hop = since < 0 ? 0 : 46 * Math.exp(-3 * since) * Math.abs(Math.sin(since * 6.4));
  const idle = 0.012 * Math.sin(cycles(5, u));
  const rock = since < 0 ? idle : 0.15 * Math.exp(-2.8 * since) * Math.sin(since * 9) + idle;
  return { x, y: SURFACE + 5 * Math.sin(cycles(5, u)) - hop, rot: rock, gull: since < 0 ? 0 : ramp(since, 0, 0.18) * (1 - ramp(since, 0.6, 1.4)) };
}

/** Where the hull meets B's head (world px), for the BONK. */
export const BONK_AT: Pt = { x: 480, y: 140 };

/** The "BONK!" lettering: 0 .. 1 over its life. */
export function bonkAt(t: number): number {
  const since = wrap(t) - BUMP_T;
  return since < 0 || since > 1.1 ? 0 : Math.min(ramp(since, 0, 0.08), 1 - ramp(since, 0.7, 1.1));
}

// ---------------------------------------------------------------- the alarm clock (wake-up call)

/** The alarm clock rattling beside B's face on "wake-up call": 0 .. 1 in, and its shake. */
export function alarmAt(t: number): { readonly pop: number; readonly shake: number } {
  const u = wrap(t);
  const pop = ramp(u, AT.wake - 0.1, AT.wake + 0.2) * (1 - ramp(u, AT.call + 0.5, AT.call + 0.8));
  return { pop, shake: u < AT.wake - 0.1 || u > AT.call + 0.6 ? 0 : Math.sin(u * 95) };
}
