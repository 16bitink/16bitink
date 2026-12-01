import { clamp01, lerp, ramp, smooth } from '../short';
import { LINES, spokenAt, type LineId } from './lines';

/**
 * The choreography of "The bear and the golden fish", as pure functions of loop time (seconds).
 *
 *   0.2  Fish (in the bear's paws, at his open mouth): "Wait, wait! Don't eat me! I'll grant you THREE wishes!"
 *   4.3  Bear, thinking: "Uhhh… make me smart!"           7.5  poof: glasses, chest out
 *   8.4  Bear, amazed: "Holy SALMON… I'm SMART!"           11.15 poof: a salmon slaps onto his head
 *  11.8  Bear, shocked: "A salmon?! I must be losing my MIND!"
 *  14.55 poof: a thought cloud leaves his ear and pops, the glasses vanish, salmon and fish flop into the river
 *  15.5  Bear, dopey: "Fishies, fishies, fishies…" swipes twice, and comes up with the golden fish -> frame 1.
 */

export const LOOP_S = 18;
export const W = 1080;
export const H = 1920;

/** The bear's cut-outs are drawn bottom-centre at BEAR_X, BEAR_BASE, at BEAR_SCALE screen px per cut-out px. */
export const BEAR_X = 540;
export const BEAR_BASE = 1850;
export const BEAR_SCALE = 1.62;
/** The river's surface across his middle: everything below is drawn again through the water. */
export const WATERLINE = 1612;

export const POOFS = [7.5, 11.15, 14.55] as const;
export const POOF_S = 0.85;

export type BearKey = 'grab' | 'think' | 'smart' | 'amazed' | 'shocked' | 'dopey' | 'swipe';
/** Pose changes: [from, key]. Each crossfades in over BEAR_FADE_S. Changes at a poof sit under its smoke. */
export const BEAR_TRACK: readonly (readonly [number, BearKey])[] = [
  [0, 'grab'], [4.1, 'think'], [7.66, 'smart'], [8.2, 'amazed'], [11.4, 'shocked'], [14.72, 'dopey'], [16.12, 'swipe'], [17.02, 'grab'],
];
export const BEAR_FADE_S = 0.14;
export const GLASSES: ReadonlySet<BearKey> = new Set(['smart', 'amazed', 'shocked']);

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
const easeOutBack = (u: number): number => {
  const v = clamp01(u) - 1;
  return 1 + 2.45 * v * v * v + 1.45 * v * v;
};

export interface BearState {
  readonly from: BearKey;
  readonly to: BearKey;
  /** 0 = `from`, 1 = `to`. */
  readonly mix: number;
  /** Body offset (screen px) and tilt (rad) on top of the pose: breathing, swipes, the jolt at a poof. */
  readonly dx: number;
  readonly dy: number;
  readonly tilt: number;
}

/** A swipe at the water: the body dips forward and back. */
const SWIPES = [16.32, 16.86] as const;

export function bearAt(time: number): BearState {
  const t = wrap(time);
  let i = 0;
  while (i < BEAR_TRACK.length - 1 && t >= BEAR_TRACK[i + 1]![0]) i++;
  const [at, key] = BEAR_TRACK[i]!;
  const prev = BEAR_TRACK[i === 0 ? BEAR_TRACK.length - 1 : i - 1]![1];
  const mix = i === 0 ? 1 : clamp01((t - at) / BEAR_FADE_S);
  // breathing: 8 slow breaths a loop, so it is the same at the seam
  const breath = Math.sin((2 * Math.PI * 8 * t) / LOOP_S);
  const dip = SWIPES.reduce((s, at2) => s + Math.max(0, 1 - Math.abs(t - at2) / 0.22), 0);
  const jolt = POOFS.reduce((s, p) => s + Math.max(0, 1 - Math.abs(t - p - 0.22) / 0.25), 0);
  // frame 1: he is about to bite, leaning in a little towards the fish, a hungry bounce
  const hungry = key === 'grab' ? Math.sin(2 * Math.PI * 3 * t) * 0.5 + 0.5 : 0;
  return {
    from: mix >= 1 ? key : prev,
    to: key,
    mix,
    dx: 18 * dip,
    dy: 4 * breath + 46 * dip - 10 * jolt + 5 * hungry,
    tilt: 0.05 * dip - 0.012 * jolt,
  };
}

export type FishKey = 'fish-open' | 'fish-shut' | 'fish-worried' | 'fish-horrified' | 'fish-grant' | 'fish-sly';

export interface FishState {
  readonly key: FishKey;
  /** Centre on screen, width in px, rotation (rad), opacity, and the glow behind it (0..1). */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly rot: number;
  readonly alpha: number;
  readonly glow: number;
  /** In the bear's paws (his paws are drawn over it). */
  readonly held: boolean;
}

/** Where the fish sits in the grab pose's paws, and where it hovers while it grants the wishes. */
export const HOLD = { x: 566, y: 786, width: 458 } as const;
export const HOVER = { x: 196, y: 668, width: 300 } as const;
/** Where the swiping paw meets the water. */
export const PAW_WATER = { x: 752, y: WATERLINE + 8 } as const;
const DIVE = { from: 14.96, to: 15.46 } as const;
const CATCH = { from: 16.92, to: 17.2 } as const;

/** The fish's face over the loop: begging, pleading, granting, worried, sly, horrified, then begging again. */
function fishKeyAt(t: number, talking: boolean): FishKey {
  if (t < 4.1) return talking ? 'fish-open' : 'fish-shut';
  if (POOFS.some((p) => t >= p - 0.12 && t < p + 0.5)) return 'fish-grant';
  if (t < POOFS[0]) return 'fish-shut';
  if (t < DIVE.from) return 'fish-worried';
  if (t < DIVE.to + 0.1) return 'fish-sly';
  if (t < 17.62) return 'fish-horrified';
  return 'fish-shut';
}

/** `talking`: whether the fish's mouth is open now (from its voice; render.ts passes it, the tests use false). */
export function fishAt(time: number, talking = false): FishState {
  const t = wrap(time);
  const key = fishKeyAt(t, talking);
  const glowPoof = POOFS.reduce((s, p) => Math.max(s, 1 - Math.abs(t - p - 0.15) / 0.5), 0);
  const glow = 0.45 + 0.55 * clamp01(glowPoof);
  // panic wiggle while held: 5 Hz, a whole number of cycles per loop
  const wiggle = Math.sin(2 * Math.PI * 5 * t);
  if (t < 4.1 || t >= CATCH.to) {
    const shake = t < 4.1 && talking ? 1 : 0.55;
    return { key, x: HOLD.x + 6 * wiggle * shake, y: HOLD.y, width: HOLD.width, rot: 0.07 * wiggle * shake, alpha: 1, glow: 0.5, held: true };
  }
  if (t < DIVE.from) {
    const u = smooth((t - 4.1) / 0.5);
    const bob = Math.sin(2 * Math.PI * 0.9 * (t - 4.1)) * 14 * u;
    return {
      key, x: lerp(HOLD.x, HOVER.x, u), y: lerp(HOLD.y, HOVER.y, u) - 90 * Math.sin(Math.PI * u) + bob,
      width: lerp(HOLD.width, HOVER.width, u), rot: 0.04 * Math.sin(2 * Math.PI * 0.7 * t), alpha: 1, glow, held: false,
    };
  }
  if (t < DIVE.to) {
    const u = clamp01((t - DIVE.from) / (DIVE.to - DIVE.from));
    const ease = smooth(u);
    return {
      key, x: lerp(HOVER.x, PAW_WATER.x - 40, ease), y: lerp(HOVER.y, PAW_WATER.y + 40, ease) - 160 * Math.sin(Math.PI * u),
      width: HOVER.width * 0.9, rot: lerp(-0.2, 1.1, u), alpha: 1, glow: 0.4, held: false,
    };
  }
  if (t < CATCH.from) return { key, x: PAW_WATER.x, y: PAW_WATER.y + 60, width: 0, rot: 0, alpha: 0, glow: 0, held: false };
  const u = smooth((t - CATCH.from) / (CATCH.to - CATCH.from));
  return {
    key, x: lerp(PAW_WATER.x, HOLD.x, u) + 30 * Math.sin(Math.PI * u), y: lerp(PAW_WATER.y, HOLD.y, u) - 40 * Math.sin(Math.PI * u),
    width: lerp(HOVER.width, HOLD.width, u), rot: lerp(0.4, 0, u), alpha: 1, glow: 0.5, held: false,
  };
}

export interface SalmonState {
  readonly key: 'salmon' | 'salmon-flop';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly rot: number;
  readonly alpha: number;
}

/** The second wish: a plain salmon drops onto his head, flops there, and slides off into the river at the third poof. */
export const SALMON = { appear: 11.24, lands: 11.52, slide: 14.86, gone: 15.3 } as const;
const HEAD_TOP = { x: 560, y: 808 } as const;
const SALMON_WATER = { x: 905, y: WATERLINE + 30 } as const;

export function salmonAt(time: number): SalmonState | null {
  const t = wrap(time);
  if (t < SALMON.appear || t >= SALMON.gone) return null;
  if (t < SALMON.lands) {
    const u = (t - SALMON.appear) / (SALMON.lands - SALMON.appear);
    return { key: 'salmon', x: HEAD_TOP.x + 20 * (1 - u), y: lerp(470, HEAD_TOP.y, u * u), width: 440, rot: -0.15 * (1 - u), alpha: 1 };
  }
  if (t < SALMON.slide) {
    const since = t - SALMON.lands;
    const flop = Math.sin(2 * Math.PI * 4.5 * since) * (0.06 + 0.1 * Math.exp(-since * 1.6));
    const squash = Math.exp(-since * 9) * 26;
    return { key: 'salmon', x: HEAD_TOP.x, y: HEAD_TOP.y + squash, width: 440, rot: flop, alpha: 1 };
  }
  const u = clamp01((t - SALMON.slide) / (SALMON.gone - SALMON.slide));
  return {
    key: 'salmon-flop', x: lerp(HEAD_TOP.x, SALMON_WATER.x, u), y: lerp(HEAD_TOP.y, SALMON_WATER.y, u * u) - 120 * Math.sin(Math.PI * u),
    width: 330, rot: lerp(0, 1.3, u), alpha: 1 - smooth((u - 0.85) / 0.15),
  };
}

/** The third wish: a thought cloud (with a light bulb) drifts out of his ear and pops. 0 before, 1 at the pop; null outside. */
export const CLOUD = { from: 14.6, pop: 15.06, x0: 250, y0: 850, x1: 190, y1: 610 } as const;

export function cloudAt(time: number): { readonly x: number; readonly y: number; readonly k: number; readonly pop: number } | null {
  const t = wrap(time);
  if (t < CLOUD.from || t > CLOUD.pop + 0.4) return null;
  const u = smooth((t - CLOUD.from) / (CLOUD.pop - CLOUD.from));
  return { x: lerp(CLOUD.x0, CLOUD.x1, u), y: lerp(CLOUD.y0, CLOUD.y1, u), k: easeOutBack(u * 1.6) * 0.9 + 0.1 * u, pop: clamp01((t - CLOUD.pop) / 0.4) };
}

export interface Splash {
  readonly t: number;
  readonly x: number;
  readonly size: number;
}
/** Splashes: the salmon and the fish hitting the river, the two swipes, the catch. */
export const SPLASHES: readonly Splash[] = [
  { t: SALMON.gone - 0.02, x: SALMON_WATER.x, size: 1.1 },
  { t: DIVE.to - 0.02, x: PAW_WATER.x - 40, size: 0.8 },
  { t: SWIPES[0] + 0.04, x: PAW_WATER.x, size: 0.9 },
  { t: CATCH.from, x: PAW_WATER.x, size: 1.3 },
];

/**
 * Speech bubbles: the whole line is written from the moment the bubble opens (sound-off viewers read ahead);
 * the word being said is marked (bubble.ts colours it). The fish's bubble opens just before the loop point,
 * so frame 1 already reads the whole plea and the seam shows the same bubble on both sides.
 */
export const BUBBLE_LEAD_S = 0.16;
/** The first line's bubble opens this long before its first word (wrapping past the loop point). */
export const FIRST_LEAD_S = 0.4;
export const BUBBLE_HOLD_S = 0.32;
export const BUBBLE_FADE_S = 0.18;
const POP_S = 0.18;

export interface BubbleNow {
  readonly id: LineId;
  readonly speaker: 'fish' | 'bear';
  /** Every word of the line, all shown. */
  readonly words: readonly string[];
  /** Index of the word being said now, or -1 between words / before the first. */
  readonly current: number;
  /** Pop-in scale and overall opacity. */
  readonly scale: number;
  readonly alpha: number;
}

/** When each line's bubble is up: [from, to] in loop time; `from` may be negative (the first line wraps). */
export function bubbleWindows(): readonly { readonly from: number; readonly to: number }[] {
  const froms = LINES.map((l, i) => spokenAt(l).start - (i === 0 ? FIRST_LEAD_S : BUBBLE_LEAD_S));
  return LINES.map((l, i) => {
    const next = i + 1 < LINES.length ? froms[i + 1]! : froms[0]! + LOOP_S;
    return { from: froms[i]!, to: Math.min(spokenAt(l).end + BUBBLE_HOLD_S, next - 0.02) };
  });
}

export function bubbleAt(time: number): BubbleNow | null {
  const t = wrap(time);
  const windows = bubbleWindows();
  for (const [i, line] of LINES.entries()) {
    const { from, to } = windows[i]!;
    // the first line's bubble opens before 0: read times just before the loop point as negative
    const local = from < 0 && t > LOOP_S + from ? t - LOOP_S : t;
    if (local < from || local > to) continue;
    const current = line.words.findIndex((w, k) => {
      const next = line.words[k + 1];
      return local >= line.at + w.start - 0.04 && local < (next ? line.at + next.start - 0.04 : line.at + w.end + 0.12);
    });
    return {
      id: line.id,
      speaker: line.speaker,
      words: line.words.map((w) => w.text),
      current,
      scale: 0.6 + 0.4 * easeOutBack((local - from) / POP_S),
      alpha: Math.min(ramp(local, from, from + 0.08), 1 - ramp(local, to - BUBBLE_FADE_S, to)),
    };
  }
  return null;
}

/** The credit, small, low on the right over his fur (never a face): in after the hook, out before the loop point. */
export const CREDIT = { text: 'InkFish · 16bit.ink', x: 858, y: 1238, size: 42, from: 4.6, to: 16.9 } as const;
export const creditAt = (time: number): number => {
  const t = wrap(time);
  return 0.78 * Math.min(ramp(t, CREDIT.from, CREDIT.from + 0.4), 1 - ramp(t, CREDIT.to - 0.4, CREDIT.to));
};

/** Bubbles live in this band (the brief's text area is y 270-1250). */
export const BUBBLE_BOX = { top: 292, maxWidth: 880, size: 74, lineH: 82, padX: 44, padY: 30 } as const;
