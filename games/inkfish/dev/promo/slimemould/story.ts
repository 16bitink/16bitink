import { type Pt } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, lerp, ramp, smooth } from '../short';
import { FAR, reach, TOKYO, TOWNS } from './map';
import { LOOP_S, WORDS } from './words';

/**
 * "This blob redrew Tokyo's TRAIN map!", beat by beat, every value a pure
 * function of loop time (shots.ts draws it). One mood a sentence:
 *
 * 1. hook (surprised): the glowing yellow mould spread over the dark map of
 *    the Tokyo area, its tubes linking the oat flakes, a faint ghost of the
 *    rail lines underneath that they follow.
 * 2. macro (curious): close on the living front: a fan of veins melting into
 *    a bright film; "No brain": a brain, crossed out in red.
 * 3. flakes (excited): the empty map, the mould a blob at Tokyo; tweezers
 *    set the first flake, then the rest drop onto the towns one by one.
 * 4. grow (dramatic): a dial turns through a day and a night; the front
 *    spreads a web out to every flake, then the unused tubes fade and the
 *    network thins down to its main lines.
 * 5. match (surprised): the rail lines fade up over the network, a train
 *    runs along one, and on "REAL" a glint runs down every line they share.
 * 6. icons (chuckles): no brain, no plan, no coffee: three icons, crossed out.
 * 7. again (mischievous): back to frame 1.
 */

export { LOOP_S };

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
export const boilAt = (t: number): number => Math.floor(wrap(t) * BOIL_FPS + 1e-9) % BOIL_STEPS;

/** When the nth `text` is said, in loop seconds. */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`no word "${text}" #${nth}`);
  return w.start;
}

export const AT = {
  blob: said('blob'),
  train: said('TRAIN'),
  its: said("It's"),
  slime: said('slime'),
  one: said('One'),
  giant: said('giant'),
  cell: said('cell.'),
  no: said('No'),
  brain: said('brain.'),
  scientists: said('Scientists'),
  put: said('put'),
  oat: said('oat'),
  flakes: said('flakes'),
  n36: said('36'),
  towns: said('towns'),
  tokyo: said('Tokyo'),
  are: said('are…'),
  and: said('and'),
  about: said('about'),
  day: said('DAY,'),
  grew: said('grew'),
  tubes: said('tubes'),
  linking: said('linking'),
  all: said('all!'),
  network: said('network'),
  efficient: said('efficient'),
  real: said('REAL'),
  railway: said('railway.'),
  no2: said('No', 2),
  no3: said('No', 3),
  plan: said('plan.'),
  no4: said('No', 4),
  coffee: said('coffee.'),
  and2: said('And'),
  yet: said('yet,'),
} as const;

// ---------------------------------------------------------------- scenes

export type SceneName = 'hook' | 'macro' | 'flakes' | 'grow' | 'match' | 'icons' | 'again';

export const CUTS: readonly { readonly name: SceneName; readonly from: number }[] = [
  { name: 'hook', from: 0 },
  { name: 'macro', from: AT.its - 0.1 },
  { name: 'flakes', from: AT.scientists - 0.15 },
  { name: 'grow', from: AT.and - 0.1 },
  { name: 'match', from: AT.network - 0.24 },
  { name: 'icons', from: AT.no2 - 0.2 },
  { name: 'again', from: AT.and2 - 0.18 },
];

export interface Scene { readonly name: SceneName; readonly u: number; readonly from: number; readonly to: number }

export function sceneAt(t: number): Scene {
  const u = wrap(t);
  let i = 0;
  while (i + 1 < CUTS.length && u >= CUTS[i + 1]!.from) i++;
  return { name: CUTS[i]!.name, u, from: CUTS[i]!.from, to: i + 1 < CUTS.length ? CUTS[i + 1]!.from : LOOP_S };
}
export const sceneFrom = (name: SceneName): number => CUTS.find((c) => c.name === name)!.from;

/** The map shows the finished network (frame 1's state) in these scenes. */
const FINISHED: readonly SceneName[] = ['hook', 'match', 'icons', 'again'];

// ---------------------------------------------------------------- the camera

/** The map view's zoom about the frame's centre: a slow push during the hook, still elsewhere. */
export function zoomAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u).name === 'hook' ? 1 + 0.035 * smooth(u / sceneFrom('macro')) : 1;
}

// ---------------------------------------------------------------- the network's growth

export interface Growth {
  /** How far the growth front has spread from Tokyo (in `reach` px). */
  readonly front: number;
  /** 0 while the first web is all there, 1 once the unused tubes have faded. */
  readonly thin: number;
  /** The main tubes' thickness (1 = full). */
  readonly tubes: number;
  /** The fans still exploring at the edge (0..1). */
  readonly fans: number;
}

export const FRONT = { from: AT.and + 0.12, to: AT.all - 0.2 } as const;
export const THIN = { from: AT.linking - 0.1, to: AT.all + 0.36 } as const;
export const DONE: Growth = { front: FAR + 60, thin: 1, tubes: 1, fans: 1 };

export function growthAt(t: number): Growth {
  const s = sceneAt(t);
  if (FINISHED.includes(s.name) || s.name === 'macro') return DONE;
  if (s.name === 'flakes') return { front: 0, thin: 0, tubes: 0, fans: 0 };
  const front = (FAR + 60) * smooth((s.u - FRONT.from) / (FRONT.to - FRONT.from));
  const thin = ramp(s.u, THIN.from, THIN.to);
  return { front, thin, tubes: lerp(0.42, 1, thin), fans: ramp(s.u, THIN.from + 0.3, THIN.to) };
}

/** How much of a point the front has reached (0..1, soft over 40 px). */
export const reached = (g: Growth, p: Pt): number => clamp01((g.front - reach(p)) / 40);

// ---------------------------------------------------------------- the oat flakes

/** The order the flakes go down: Tokyo first (by the tweezers), then outwards in a spiral. */
export const DROP_ORDER: readonly number[] = [0, ...TOWNS.map((_, i) => i).slice(1).sort((a, b) => {
  const key = (i: number): number => Math.atan2(TOWNS[i]!.y - TOKYO.y, TOWNS[i]!.x - TOKYO.x) + reach(TOWNS[i]!) / 140;
  return key(a) - key(b);
})];

/** The tweezers come in on "Scientists", set Tokyo's flake on "put", and leave. */
export const TWEEZERS = { in: AT.scientists - 0.12, set: AT.put + 0.04, out: AT.oat + 0.3 } as const;
const TWEEZER_OFF: Pt = { x: 1240, y: 260 };
/** How long a flake takes to fall onto its town. */
export const FALL_S = 0.16;

/** When flake `town` lands. */
export function landAt(town: number): number {
  const k = DROP_ORDER.indexOf(town);
  if (k === 0) return TWEEZERS.set;
  const [a, b] = [AT.oat + 0.02, AT.are + 0.06];
  return a + ((b - a) * (k - 1)) / (DROP_ORDER.length - 2);
}

/** Where the tweezers' tip is, and how open they are (0 = gripping), or null when they're away. */
export function tweezersAt(t: number): { readonly tip: Pt; readonly open: number } | null {
  const s = sceneAt(t);
  if (s.name !== 'flakes' || s.u > TWEEZERS.out) return null;
  const tokyo = { x: TOKYO.x + 6, y: TOKYO.y - 4 };
  if (s.u <= TWEEZERS.set) {
    const v = smooth((s.u - TWEEZERS.in) / (TWEEZERS.set - 0.08 - TWEEZERS.in));
    return { tip: { x: lerp(TWEEZER_OFF.x, tokyo.x, v), y: lerp(TWEEZER_OFF.y, tokyo.y, v) - 26 * (1 - v) * v }, open: 0 };
  }
  const v = smooth((s.u - TWEEZERS.set - 0.06) / (TWEEZERS.out - TWEEZERS.set - 0.06));
  return { tip: { x: lerp(tokyo.x, TWEEZER_OFF.x, v), y: lerp(tokyo.y, TWEEZER_OFF.y, v) }, open: ramp(s.u, TWEEZERS.set, TWEEZERS.set + 0.08) };
}

export interface FlakeState {
  /** Where it is (its town once landed). */
  readonly at: Pt;
  /** 1 on the ground, larger while it falls. */
  readonly scale: number;
  readonly alpha: number;
  /** How far the mould has crept over it. */
  readonly glaze: number;
  /** Its shadow (0 while it's high, 1 on the ground). */
  readonly shadow: number;
}

/** Mould glaze over a flake it has reached. */
export const GLAZE = 0.5;

export function flakeAt(town: number, t: number): FlakeState | null {
  const s = sceneAt(t);
  const home = TOWNS[town]!;
  if (s.name === 'macro') return null;
  if (s.name === 'grow') return { at: home, scale: 1, alpha: 1, glaze: GLAZE * reached(growthAt(t), home), shadow: 1 };
  if (s.name !== 'flakes') return { at: home, scale: 1, alpha: 1, glaze: GLAZE, shadow: 1 };
  const land = landAt(town);
  if (town === 0) {
    const tw = tweezersAt(t);
    if (s.u < TWEEZERS.in) return null;
    if (s.u < land && tw) return { at: tw.tip, scale: 1.08, alpha: 1, glaze: 0, shadow: 0.4 };
    return { at: home, scale: 1, alpha: 1, glaze: 0, shadow: 1 };
  }
  if (s.u < land - FALL_S) return null;
  const v = clamp01((s.u - (land - FALL_S)) / FALL_S);
  const bounce = s.u > land ? 0.08 * Math.sin(clamp01((s.u - land) / 0.12) * Math.PI) : 0;
  return { at: { x: home.x, y: home.y - 80 * (1 - v) * (1 - v) }, scale: 1 + 0.6 * (1 - v) + bounce, alpha: smooth(v * 2.5), glaze: 0, shadow: v };
}

// ---------------------------------------------------------------- the inoculum

/** The blob of mould at Tokyo, where it was put: how big (0..1 of its full spread). */
export function blobAt(t: number): number {
  const s = sceneAt(t);
  if (s.name === 'flakes') return 0.62;
  if (s.name === 'grow') return lerp(0.62, 1, ramp(s.u, FRONT.from, FRONT.from + 0.8));
  return 1;
}

// ---------------------------------------------------------------- the railway's ghost

/** The faint rail lines under the mould (frame 1), gone while the experiment runs. */
export const GHOST = 0.34;
export function ghostUnderAt(t: number): number {
  const s = sceneAt(t);
  if (s.name === 'flakes' || s.name === 'grow') return 0;
  if (s.name === 'match') return GHOST * ramp(s.u, s.from, s.from + 0.5);
  return GHOST;
}

/** The rail lines laid over the network, to compare. */
export const OVER = { up: AT.network, full: AT.efficient - 0.1, down: AT.no2 - 0.2, gone: AT.no2 + 0.2 } as const;
export function ghostOverAt(t: number): number {
  const s = sceneAt(t);
  if (s.name !== 'match' && s.name !== 'icons') return 0;
  return 0.92 * Math.min(ramp(s.u, OVER.up, OVER.full), 1 - ramp(s.u, OVER.down, OVER.gone));
}

/** The "match" glint: how far it has run down each shared line (0..1), or null when it isn't showing. */
export const GLINT = { from: AT.real - 0.04, to: AT.railway + 0.36 } as const;
export function glintAt(t: number): number | null {
  const s = sceneAt(t);
  if (s.name !== 'match' || s.u < GLINT.from || s.u > GLINT.to + 0.3) return null;
  return clamp01((s.u - GLINT.from) / (GLINT.to - GLINT.from));
}

/** The train's run, Tokyo → Yokohama side → the coast, along the ghost lines. */
export const TRAIN_ROUTE: readonly number[] = [0, 6, 15, 16, 30];
export const TRAIN = { from: AT.network - 0.1, to: AT.no2 - 0.25 } as const;
export function trainAt(t: number): { readonly at: Pt; readonly a: number; readonly alpha: number } | null {
  const s = sceneAt(t);
  if (s.name !== 'match' || s.u < TRAIN.from) return null;
  const pts = TRAIN_ROUTE.map((i) => TOWNS[i]!);
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  const total = seg.reduce((x, y) => x + y, 0);
  let d = total * 0.04 + total * 0.92 * smooth((s.u - TRAIN.from) / (TRAIN.to - TRAIN.from));
  let i = 0;
  while (i < seg.length - 1 && d > seg[i]!) d -= seg[i++]!;
  const [a, b] = [pts[i]!, pts[i + 1]!];
  const u = clamp01(d / seg[i]!);
  return { at: { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) }, a: Math.atan2(b.y - a.y, b.x - a.x), alpha: ghostOverAt(t) / 0.92 };
}

// ---------------------------------------------------------------- the day

/** The dial: how far it has turned (0..1) and how much it shows, during "in about a DAY". */
export const DIAL = { in: AT.and, turn0: AT.about, turn1: AT.all - 0.2, out: AT.all + 0.3 } as const;

export function dialAt(t: number): { readonly turn: number; readonly alpha: number } | null {
  const s = sceneAt(t);
  if (s.name !== 'grow') return null;
  return { turn: ramp(s.u, DIAL.turn0, DIAL.turn1), alpha: Math.min(ramp(s.u, DIAL.in, DIAL.in + 0.2), 1 - ramp(s.u, DIAL.out - 0.25, DIAL.out)) };
}

/** The night falling over the map and lifting again as the dial turns. */
export function nightAt(t: number): number {
  const d = dialAt(t);
  return d ? 0.42 * Math.sin(Math.PI * d.turn) ** 2 : 0;
}

/** The label on Tokyo while the experiment is set up and grows. */
export function tokyoLabelAt(t: number): number {
  const s = sceneAt(t);
  if (s.name !== 'flakes' && s.name !== 'grow') return 0;
  return Math.min(ramp(s.u, AT.tokyo - 0.1, AT.tokyo + 0.1), 1 - ramp(s.u, AT.grew, AT.grew + 0.3));
}

// ---------------------------------------------------------------- no brain, no plan, no coffee

export type IconName = 'brain' | 'plan' | 'coffee';

export interface IconBeat { readonly name: IconName; readonly in: number; readonly cross: number }

/** The macro shot's brain ("No brain."), then the three in a row. */
export const MACRO_BRAIN: IconBeat = { name: 'brain', in: AT.no - 0.12, cross: AT.brain + 0.06 };
export const ICONS: readonly IconBeat[] = [
  { name: 'brain', in: AT.no2 - 0.1, cross: AT.no2 + 0.22 },
  { name: 'plan', in: AT.no3 - 0.1, cross: AT.plan + 0.04 },
  { name: 'coffee', in: AT.no4 - 0.1, cross: AT.coffee + 0.04 },
];
export const CROSS_S = 0.26;
export const ICONS_OUT = { from: AT.and2 - 0.28, to: AT.and2 + 0.06 } as const;

/** An icon's pop-in scale (0 before it comes, a small overshoot, then 1) and how far its cross is painted. */
export function iconAt(beat: IconBeat, t: number, out = ICONS_OUT): { readonly k: number; readonly cross: number; readonly alpha: number } {
  const u = wrap(t);
  const v = clamp01((u - beat.in) / 0.22);
  const k = v <= 0 ? 0 : 1 + 0.12 * Math.sin(v * Math.PI) * (1 - v) + (smooth(v) - 1) * 0.6;
  return { k: Math.max(0, k), cross: clamp01((u - beat.cross) / CROSS_S), alpha: smooth(v * 1.6) * (1 - ramp(u, out.from, out.to)) };
}

/** The map dims behind the icons. */
export function dimAt(t: number): number {
  const s = sceneAt(t);
  if (s.name !== 'icons' && s.name !== 'again') return 0;
  return 0.55 * Math.min(ramp(s.u, sceneFrom('icons'), sceneFrom('icons') + 0.25), 1 - ramp(s.u, ICONS_OUT.from, ICONS_OUT.to));
}

// ---------------------------------------------------------------- the macro shot

/** The front creeping forward through the macro shot (its radius, 0..1 of full). */
export function macroGrowAt(t: number): number {
  const s = sceneAt(t);
  return 0.9 + 0.1 * smooth((s.u - s.from) / (s.to - s.from));
}
