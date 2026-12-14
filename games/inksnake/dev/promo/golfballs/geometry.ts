import type { Pt } from '../sprites';

/**
 * Where everything stands, in the coop's world px (the nest shot's camera at
 * zoom 1 is the frame itself). The python is BODY.base wide and BODY.length
 * long (a carpet python about 80 cm long, a golf ball 4.3 cm across: the
 * ball is about 1.45 times the body's width). Two poses: lying on the straw
 * (the hook, the "don't digest" shot, the recovery on the vet's towel) and
 * sliding along SLIDE, a path from the box's straw back out across the
 * floor (the slide in, the swallows, "It came for eggs").
 */
export const BODY = { base: 34, length: 1060 } as const;
export const BALL_R = 27;
/** How far the snout sits ahead of the neck's join, world px (the head sprite's 50 units at the body's width). */
export const SNOUT = (50 * BODY.base) / 24;

/** The nest box: its painted cut-out's place (centre x, bottom y) and scale; the front plank's top, where the straw hides. */
export const BOX = { x: 630, bottom: 1150, scale: 0.95, lipTop: 1012 } as const;
/** The four golf balls in the straw, left to right (the snake eats them in this order). */
export const BALLS: readonly Pt[] = [
  { x: 622, y: 988 }, { x: 678, y: 982 }, { x: 734, y: 988 }, { x: 790, y: 982 },
];
/** The wall meets the floor here (world y). */
export const FLOOR_Y = 880;

/** A smooth curve through `pts` (Catmull-Rom), resampled every `step` px. */
export function smoothPath(pts: readonly Pt[], step = 3): Pt[] {
  const dense: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  dense.push(pts[pts.length - 1]!);
  const out: Pt[] = [dense[0]!];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1]!;
    const b = dense[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let s = step - carry;
    while (s <= len) {
      out.push({ x: a.x + ((b.x - a.x) * s) / len, y: a.y + ((b.y - a.y) * s) / len });
      s += step;
    }
    carry = len - (s - step);
  }
  return out;
}

export const STEP = 3;

/**
 * Lying on the straw for the hook and the worry shot, head first: the head
 * up at the right, the run that holds the four balls slanting down-left
 * across the frame and the rest of the body out of shot beyond the left edge.
 */
export const LIE: readonly Pt[] = smoothPath([
  { x: 440, y: 1150 }, { x: 355, y: 1235 }, { x: 270, y: 1320 }, { x: 185, y: 1405 }, { x: 110, y: 1490 }, { x: 60, y: 1580 },
  { x: 30, y: 1680 }, { x: 20, y: 1780 }, { x: 30, y: 1880 }, { x: 60, y: 1970 }, { x: 100, y: 2060 }, { x: 140, y: 2150 },
], STEP).slice(0, Math.round(BODY.length / STEP));

/**
 * Lying on the clinic towel after the vet: the head raised a little at the
 * right, the neck easing down, a lazy U-turn and the rest of the body back
 * right below it.
 */
export const LIE_REST: readonly Pt[] = smoothPath([
  { x: 446, y: 1176 }, { x: 410, y: 1198 }, { x: 352, y: 1216 }, { x: 270, y: 1224 }, { x: 180, y: 1218 },
  { x: 96, y: 1224 }, { x: 10, y: 1230 }, { x: -62, y: 1252 }, { x: -92, y: 1290 }, { x: -64, y: 1328 }, { x: 10, y: 1346 }, { x: 92, y: 1350 },
  { x: 200, y: 1352 }, { x: 310, y: 1346 }, { x: 410, y: 1336 }, { x: 492, y: 1316 }, { x: 560, y: 1290 },
], STEP).slice(0, Math.round(BODY.length / STEP));

/** Where the balls lie in the body when it is lying down: distances from the neck's join, world px (a tight row, just behind the jaw). */
export const LIE_LUMPS: readonly number[] = [64, 126, 188, 250];

/**
 * The slide: from the far end of the box's straw (index 0) back over the
 * box's front plank, down its face to the floor and away left along it.
 * The neck's join sits `s` px along it; the body follows behind.
 */
export const SLIDE: readonly Pt[] = smoothPath([
  { x: 980, y: 984 }, { x: 760, y: 984 }, { x: 540, y: 984 }, { x: 482, y: 996 }, { x: 448, y: 1030 },
  { x: 420, y: 1120 }, { x: 392, y: 1190 }, { x: 330, y: 1238 }, { x: 200, y: 1250 }, { x: 0, y: 1246 },
  { x: -300, y: 1252 }, { x: -700, y: 1248 }, { x: -1200, y: 1252 }, { x: -1800, y: 1250 },
], STEP);

/** Arc length along SLIDE where it first comes back to x (the box's straw and the curve over the plank). */
export function slideAtX(x: number): number {
  const i = SLIDE.findIndex((p) => p.x <= x);
  return (i < 0 ? SLIDE.length - 1 : i) * STEP;
}

/** The join at rest, the snout just short of the first ball. */
export const REST_S = slideAtX(BALLS[0]!.x - BALL_R - SNOUT + 4);
/** The join as the snout reaches ball `i`. */
export const reachS = (i: number): number => slideAtX(BALLS[i]!.x + 2 - SNOUT);
/** Off frame to the left: the head far out of the nest shot. */
export const AWAY_S = slideAtX(BALLS[0]!.x) + 1250;

/** The spine from the join at arc length `s` along SLIDE, for the body's length. */
export function slideSpine(s: number): Pt[] {
  const from = Math.max(0, Math.round(s / STEP));
  return SLIDE.slice(from, Math.min(SLIDE.length, from + Math.round(BODY.length / STEP)));
}

/**
 * How much a ball `r` in radius at `at` swells the body at `d`: a round
 * profile (the skin stretched over the ball), back to the plain body a
 * little past the ball's edge, so four balls in a row read as four lumps.
 */
export function lumpAt(d: number, at: number, r: number, base: number): number {
  const reach = r * 1.15;
  const off = Math.abs(d - at);
  if (off >= reach || r <= 0) return 0;
  return Math.max(0, r * 2.08 - base) * (1 - (off / reach) ** 2) ** 0.7;
}

/** The body's width at `d` px behind the join: full, tapering to the tail, swollen by each lump (the biggest wins). */
export function widthAt(d: number, lumps: readonly number[], base: number = BODY.base, r: number = BALL_R): number {
  const u = d / BODY.length;
  const taper = u < 0.55 ? 1 : 1 - 0.86 * ((u - 0.55) / 0.45) ** 1.6;
  const neck = d < 30 ? 0.92 + 0.08 * (d / 30) : 1;
  const swell = lumps.reduce((m, at) => Math.max(m, lumpAt(d, at, r, base)), 0);
  return base * taper * neck + swell;
}

export const widthsOf = (spine: readonly Pt[], lumps: readonly number[]): number[] => spine.map((_, i) => widthAt(i * STEP, lumps));
