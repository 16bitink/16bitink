import { clamp01, lerp, ramp, smooth } from '../short';
import { LINES, clipAt, spokenAt, type LineId } from './lines';

/**
 * "The bear and the golden fish: Christmas", as pure functions of loop time (seconds). Same bear, fish and river
 * as #174 (bearanim), in winter.
 *
 *   0.0  Fish (held up in the Santa-hatted bear's paws, eyes rolling, groans): "Oh no. Not YOU again!"
 *   4.4  Bear, bouncing: "It's CHRISTMAS! Three wishes!"        6.82 Fish, sighing: "...Fine." and floats up
 *   8.58 Bear, arms up: "I wish for a WHITE Christmas!"         10.62 poof: heavy snow, a heap dumps on him
 *  11.45 Bear, snowed under, offended: "Hey! Not ME!"
 *  13.1  Bear, paws together: "I wish for a present!"          14.6 poof: a tiny gift lands in his paws, he opens it
 *  15.75 Bear, holding up one pair of striped socks: "...Socks?" tosses them, grabs the fish
 *  17.3  Bear, hugging the fish: "I wish I could keep you FOREVER!"
 *  19.75 poof: the fish is a gold ornament on a little tree on the bank   20.3 Ornament: "Merry Christmas!"
 *  21.6  he shakes like a wet dog, the snow flies off; 22.3 plucks the ornament; 22.98 poof: the fish in his paws.
 */

export const LOOP_S = 24;
export const W = 1080;
export const H = 1920;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
/** bearanim's and bearink's moving parts loop every 18 s: run them at 18/24 speed so they loop with this short. */
export const RIG_TIME = 18 / LOOP_S;

/** The bear's base on screen (bearanim's), and the river's surface. */
export const BEAR_X = 540;
export const BEAR_BASE = 1850;
export const WATERLINE = 1612;

export interface Poof {
  readonly t: number;
  readonly x: number;
  readonly y: number;
  readonly k: number;
}
export const POOF_S = 0.85;
/** The wishes: white Christmas (over his head), the present (at his paws), forever (at the hug and at the tree), the pluck. */
export const POOFS: readonly Poof[] = [
  { t: 10.62, x: 548, y: 760, k: 1 },
  { t: 14.6, x: 540, y: 1180, k: 0.75 },
  { t: 19.75, x: 560, y: 1300, k: 0.95 },
  { t: 19.75, x: 320, y: 680, k: 0.85 },
  { t: 22.98, x: 500, y: 1290, k: 1.05 },
  { t: 22.98, x: 380, y: 1060, k: 0.8 },
  { t: 22.98, x: 250, y: 650, k: 0.95 },
];
export const POOF_TIMES: readonly number[] = [...new Set(POOFS.map((p) => p.t))];

// ------------------------------------------------------------------ the golden fish

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly rot: number;
}
/** Held up in both paws in front of his chest (frame 1), hovering at the right while it grants, hugged. */
export const HOLD: Place = { x: 540, y: 1330, width: 680, rot: -0.05 };
export const HOVER: Place = { x: 200, y: 700, width: 340, rot: 0 };
export const HUG: Place = { x: 530, y: 1352, width: 560, rot: 0.04 };

export const FISH_T = { slip: 7.05, hover: 7.75, fly: 16.95, hugged: 17.4, ornament: 19.85, back: 23.12 } as const;

/** The bear's bounce while he says "It's CHRISTMAS!" (screen px, whole cycles a loop); the held fish bounces with him. */
export const BOUNCE = { from: 4.35, to: 6.85, hz: 3, px: 16 } as const;
export const bounceAt = (time: number): number => {
  const t = wrap(time);
  const w = Math.min(ramp(t, BOUNCE.from, BOUNCE.from + 0.3), 1 - ramp(t, BOUNCE.to - 0.3, BOUNCE.to));
  return w <= 0 ? 0 : -BOUNCE.px * Math.abs(Math.sin(Math.PI * BOUNCE.hz * t)) * w;
};

export interface FishNow extends Place {
  readonly alpha: number;
  readonly glow: number;
  /** In his paws (his right paw is drawn over it). */
  readonly held: boolean;
}

const placeLerp = (a: Place, b: Place, u: number, arc: number): Place => ({
  x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - arc * Math.sin(Math.PI * u), width: lerp(a.width, b.width, u), rot: lerp(a.rot, b.rot, u),
});

export function fishAt(time: number): FishNow {
  const t = wrap(time);
  // a small squirm in his paws while it groans and grumbles (4 Hz, whole cycles a loop)
  const squirm = Math.sin(2 * Math.PI * 4 * t);
  if (t < FISH_T.slip || t >= FISH_T.back) {
    const groan = t < 4.2 ? 1 : 0.4;
    return { ...HOLD, x: HOLD.x + 4 * squirm * groan, y: HOLD.y + bounceAt(t), rot: HOLD.rot + 0.035 * squirm * groan, alpha: 1, glow: 0.45, held: true };
  }
  const glowPoof = POOF_TIMES.reduce((s, p) => Math.max(s, 1 - Math.abs(t - p - 0.15) / 0.5), 0);
  const glow = 0.4 + 0.6 * clamp01(glowPoof);
  if (t < FISH_T.hover) {
    // it slips out sideways to his left first (clear of his face), then floats up
    const u = (t - FISH_T.slip) / (FISH_T.hover - FISH_T.slip);
    const ux = smooth(Math.min(1, u * 1.7));
    const uy = smooth(u) ** 1.6;
    return {
      x: lerp(HOLD.x, HOVER.x, ux), y: lerp(HOLD.y, HOVER.y, uy), width: lerp(HOLD.width, HOVER.width, smooth(Math.min(1, u * 2))),
      rot: lerp(HOLD.rot, HOVER.rot, ux) - 0.25 * Math.sin(Math.PI * u), alpha: 1, glow, held: false,
    };
  }
  if (t < FISH_T.fly) {
    const bob = Math.sin(2 * Math.PI * 0.75 * (t - FISH_T.hover)) * 14;
    return { ...HOVER, y: HOVER.y + bob, rot: 0.05 * Math.sin(2 * Math.PI * 0.5 * t), alpha: 1, glow, held: false };
  }
  if (t < FISH_T.hugged) {
    const u = smooth((t - FISH_T.fly) / (FISH_T.hugged - FISH_T.fly));
    return { ...placeLerp(HOVER, HUG, u, 60), alpha: 1, glow: 0.4, held: false };
  }
  if (t < FISH_T.ornament) {
    const since = t - FISH_T.hugged;
    // squeezed: a little squish of a wriggle
    return { ...HUG, x: HUG.x + 5 * Math.sin(2 * Math.PI * 3 * since), rot: HUG.rot + 0.03 * Math.sin(2 * Math.PI * 3 * since + 1), alpha: 1, glow: 0.35, held: true };
  }
  return { ...HUG, alpha: 0, glow: 0, held: false };
}

/** The fish's face over the loop (fishface.ts turns these into numbers). */
export type FishMood = 'groan' | 'grumble' | 'flat' | 'sigh' | 'bored' | 'grant' | 'sly' | 'squeezed';
export function fishMoodAt(time: number): FishMood {
  const t = wrap(time);
  if (POOF_TIMES.some((p) => t >= p - 0.12 && t < p + 0.5) && t > 8 && t < 19) return 'grant';
  if (t >= FISH_T.back - 0.15 || t < 0.98) return 'groan';
  if (t < 4.2) return 'grumble';
  if (t < 6.85) return 'flat';
  if (t < FISH_T.hover) return 'sigh';
  if (t >= 10.9 && t < 13.0) return 'sly';
  if (t < FISH_T.fly) return 'bored';
  return 'squeezed';
}

// ------------------------------------------------------------------ the Christmas things

/** The snow heap: falls on him at the first wish, stays, and flies off when he shakes. */
export const HEAP = { fall: 10.68, land: 10.84, shake: 21.6, clean: 22.36 } as const;
/** How snowed-under he is: 0 brown .. 1 covered. */
export function snowedAt(time: number): number {
  const t = wrap(time);
  if (t < HEAP.land) return 0;
  if (t < HEAP.shake) return 1;
  return 1 - smooth((t - HEAP.shake) / (HEAP.clean - HEAP.shake));
}
/** The wet-dog shake (0..1 envelope) and its swing (-1..1, 6 a second). */
export function shakeAt(time: number): { readonly k: number; readonly swing: number } {
  const t = wrap(time);
  const u = (t - (HEAP.shake - 0.05)) / (HEAP.clean - HEAP.shake + 0.1);
  if (u <= 0 || u >= 1) return { k: 0, swing: 0 };
  return { k: Math.sin(Math.PI * u) ** 0.6, swing: Math.sin(2 * Math.PI * 6.5 * (t - HEAP.shake)) };
}

/** Heavy snowfall from the first wish until the last poof (light flakes fall all the time). */
export const SNOWFALL = { from: 10.62, full: 11.2, ebb: 22.98, gone: 23.6 } as const;
export const heavySnowAt = (time: number): number => {
  const t = wrap(time);
  return Math.min(ramp(t, SNOWFALL.from, SNOWFALL.full), 1 - ramp(t, SNOWFALL.ebb, SNOWFALL.gone));
};

/** The present: drops out of the poof into his paws, the lid pops, socks come out; he tosses them for the fish. */
export const GIFT = { appear: 14.68, land: 14.9, pop: 15.24, socks: 15.32, toss: 16.78, gone: 17.6 } as const;

/** The tree and the ornament: there from the third poof to the last; he plucks it at `grab`. */
export const TREE = { x: 262, base: 866, h: 540, wide: 0.86, from: 19.82, to: 23.06 } as const;
/**
 * The ornament: the fish itself, stiff and glassy gold, hung by a cap on its back (fish units `cap`) from a ribbon
 * tied to a branch at (pivotX, pivotY); `width` like the fish in his paws. He plucks it by the belly (`grab`, fish
 * units) at time `grabAt`.
 */
export const ORNAMENT = { pivotX: 318, pivotY: 500, ribbon: 96, width: 600, cap: { x: -60, y: -125 }, grab: { x: -60, y: 104 }, grabAt: 22.88 } as const;

export interface FishSpot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly rot: number;
}

/** A point given in fish units on a fish at `s`, on screen (bearanim fishFace's fishToWorld, kept local). */
export function spotToWorld(s: FishSpot, p: { readonly x: number; readonly y: number }): { x: number; y: number } {
  const k = s.width / 1000;
  const c = Math.cos(s.rot);
  const n = Math.sin(s.rot);
  return { x: s.x + (p.x * c - p.y * n) * k, y: s.y + (p.x * n + p.y * c) * k };
}

/** The ornament hanging from `pivot`, its ribbon turned by `angle`, scaled by `k`: where the fish is drawn. */
export function ornamentSpot(pivot: { readonly x: number; readonly y: number }, angle: number, k: number): FishSpot {
  const cap = { x: pivot.x - Math.sin(angle) * ORNAMENT.ribbon * k, y: pivot.y + Math.cos(angle) * ORNAMENT.ribbon * k };
  const zero = spotToWorld({ x: 0, y: 0, width: ORNAMENT.width * k, rot: angle }, ORNAMENT.cap);
  return { x: cap.x - zero.x, y: cap.y - zero.y, width: ORNAMENT.width * k, rot: angle };
}

/** The ornament at rest on the tree. */
export const ORNAMENT_REST: FishSpot = ornamentSpot({ x: ORNAMENT.pivotX, y: ORNAMENT.pivotY }, 0, 1);
/** Where his paw takes it (its belly), on screen. */
export const ORNAMENT_GRAB_AT = spotToWorld(ORNAMENT_REST, ORNAMENT.grab);
export const treeShownAt = (time: number): number => {
  const t = wrap(time);
  return t >= TREE.from && t < TREE.to ? 1 : 0;
};
/** The tree pops in under the poof's smoke: its scale 0..1 (a little overshoot). */
export const treeScaleAt = (time: number): number => {
  const t = wrap(time);
  if (!treeShownAt(t)) return 0;
  const u = clamp01((t - TREE.from) / 0.3);
  const v = u - 1;
  return 1 + 2.2 * v * v * v + 1.2 * v * v;
};

// ------------------------------------------------------------------ bubbles and the credit

export const BUBBLE_LEAD_S = 0.16;
/** The first line's bubble opens this long before the loop point (frame 1 already reads it). */
export const FIRST_LEAD_S = 0.35;
export const BUBBLE_HOLD_S = 0.32;
export const BUBBLE_FADE_S = 0.18;
const POP_S = 0.18;
export const BUBBLE_BOX = { top: 292, maxWidth: 880, size: 74, lineH: 82, padX: 44, padY: 30 } as const;

export interface BubbleNow {
  readonly id: LineId;
  readonly speaker: 'fish' | 'bear';
  readonly words: readonly string[];
  readonly current: number;
  readonly scale: number;
  readonly alpha: number;
}

const easeOutBack = (u: number): number => {
  const v = clamp01(u) - 1;
  return 1 + 2.45 * v * v * v + 1.45 * v * v;
};

/** When each line's bubble is up: [from, to] in loop time; the first opens before 0 (wrapping). */
export function bubbleWindows(): readonly { readonly from: number; readonly to: number }[] {
  const froms = LINES.map((l, i) => (i === 0 ? clipAt(l).start - FIRST_LEAD_S : Math.min(clipAt(l).start, spokenAt(l).start) - BUBBLE_LEAD_S));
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
    const local = from < 0 && t > LOOP_S + from ? t - LOOP_S : t;
    if (local < from || local > to) continue;
    const current = line.words.findIndex((w, k) => {
      const next = line.words[k + 1];
      return local >= line.at + w.start - 0.04 && local < (next ? line.at + next.start - 0.04 : line.at + w.end + 0.12);
    });
    // the first bubble is already whole at frame 1 (it pops in before the loop point)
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

/**
 * The credit, small, low on the right over his fur (never a face): in after the hook, out while the heap squashes his
 * head down, back until before the hug.
 */
export const CREDIT = { text: 'InkFish · 16bit.ink', x: 880, y: 1240, size: 38, windows: [[4.6, 10.5], [13.2, 16.7]] } as const;
export const creditAt = (time: number): number => {
  const t = wrap(time);
  return 0.8 * Math.max(...CREDIT.windows.map(([from, to]) => Math.max(0, Math.min(ramp(t, from, from + 0.4), 1 - ramp(t, to - 0.4, to)))));
};
