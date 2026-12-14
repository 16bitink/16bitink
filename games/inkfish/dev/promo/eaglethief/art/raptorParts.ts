import { type Pt } from '../../../../src/art/pen';
import { hair, INK, type Ink, lerpPt, outline, PAPER_FILL, quad, scallops, shadeIn, tube, wash } from './ink';
import { featherShape } from './wing';

/**
 * The raptors' tails and feet in the game's pen (see ink.ts), in the bird's own units (facing right, y down):
 * a tail is a fan of feathers; a foot is a yellow scaly leg with three toes forward, one back, and black hooked
 * talons, under feathered "trousers". The wings are in wing.ts.
 */

const dir = (a: number): Pt => ({ x: Math.cos(a), y: Math.sin(a) });
const add = (p: Pt, d: Pt, k: number): Pt => ({ x: p.x + d.x * k, y: p.y + d.y * k });

export interface TailInk {
  readonly color: string;
  readonly alpha: number;
  readonly bars: boolean;
}

/** A fan of `n` tail feathers from `base`, pointing along `a`. */
export function drawTail(k: Ink, base: Pt, a: number, len: number, spread: number, n: number, ink: TailInk, width = 26): void {
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0.5 : i / (n - 1);
    const fa = a + spread * (f - 0.5);
    const l = len * (1 - 0.12 * Math.abs(f - 0.5) * 2);
    const b = add(base, dir(fa + Math.PI / 2), (f - 0.5) * width * 0.6);
    const tip = add(b, dir(fa), l);
    const shape = featherShape(b, tip, width);
    wash(k, shape, ink.color, ink.alpha);
    if (ink.bars) {
      k.pen.clipped(shape, () => {
        for (let s = 0.25; s < 0.95; s += 0.14) {
          const c = lerpPt(b, tip, s);
          hair(k, [add(c, dir(fa + Math.PI / 2), -width), add(c, dir(fa + Math.PI / 2), width)], 2.2, '#3a2a1c', 0.5);
        }
      });
    }
    hair(k, [lerpPt(b, tip, 0.1), lerpPt(b, tip, 0.88)], 1, INK, 0.45);
    outline(k, shape, 2);
  }
}

// ---------------------------------------------------------------- feet

export const FOOT_YELLOW = '#efbe2c';

export interface Foot {
  readonly hip: Pt;
  readonly ankle: Pt;
  /** Which way the front toes point (radians). */
  readonly fwd: number;
  /** 0 open .. 1 clenched. */
  readonly curl: number;
  /** How far the three front toes fan apart. */
  readonly spread: number;
  readonly toeLen: number;
  readonly far?: boolean;
}

export interface LegInk {
  /** Feathered "trousers" over the top of the leg. */
  readonly trousers: string;
  readonly trouserAlpha: number;
  /** How far down the leg the trousers reach, 0 .. 1. */
  readonly trouserLen: number;
}

/** A black talon, hooked toward the sole, from `at` along `a`. */
function talon(k: Ink, at: Pt, a: number, turn: number, len: number, w: number): void {
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  const steps = 6;
  let p = at;
  let ang = a;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const hw = (w / 2) * (1 - s * 0.95);
    const n = dir(ang + Math.PI / 2);
    outer.push(add(p, n, hw));
    inner.push(add(p, n, -hw));
    p = add(p, dir(ang), len / steps);
    ang += turn / steps;
  }
  const shape = [...outer, ...inner.reverse()];
  k.pen.fill(shape, '#1d1a1c', 1);
  hair(k, outer.slice(1, 4), 0.9, '#8a8890', 0.7);
}

function toe(k: Ink, from: Pt, a: number, len: number, curl: number, w: number): void {
  const pts: Pt[] = [from];
  let p = from;
  const segs = [0.42, 0.33, 0.25];
  segs.forEach((s, i) => {
    p = add(p, dir(a + curl * 0.55 * (i + 0.5)), len * s);
    pts.push(p);
  });
  tube(k, pts, w / k.px, FOOT_YELLOW, 2);
  // Scales across the toe.
  for (let i = 1; i < pts.length; i++) {
    const m = lerpPt(pts[i - 1]!, pts[i]!, 0.5);
    const d = Math.atan2(pts[i]!.y - pts[i - 1]!.y, pts[i]!.x - pts[i - 1]!.x) + Math.PI / 2;
    hair(k, [add(m, dir(d), -w * 0.4), add(m, dir(d), w * 0.4)], 1, INK, 0.5);
  }
  const last = Math.atan2(pts[3]!.y - pts[2]!.y, pts[3]!.x - pts[2]!.x);
  talon(k, add(pts[3]!, dir(last), w * 0.2), last, (curl >= 0 ? 1 : -1) * (0.9 + Math.abs(curl) * 0.6), len * 0.32, w * 0.85);
}

/** The leg from the hip, its feathered trousers, the scaly yellow shank and the four toes. */
export function drawLeg(k: Ink, f: Foot, ink: LegInk): void {
  const w = f.toeLen * 0.21;
  const knee = lerpPt(f.hip, f.ankle, 0.35);
  tube(k, [knee, f.ankle], (w * 1.25) / k.px, FOOT_YELLOW, 2.2);
  const d = Math.atan2(f.ankle.y - knee.y, f.ankle.x - knee.x);
  for (let s = 0.4; s < 1; s += 0.14) {
    const m = lerpPt(knee, f.ankle, s);
    hair(k, [add(m, dir(d + Math.PI / 2), -w * 0.6), add(m, dir(d + Math.PI / 2), w * 0.6)], 1, INK, 0.5);
  }
  // The hind toe back, then the three front toes over it.
  toe(k, f.ankle, f.fwd + Math.PI - 0.35, f.toeLen * 0.62, -f.curl, w);
  for (const s of [1, -1, 0]) toe(k, f.ankle, f.fwd + s * f.spread * 0.5, f.toeLen * (s === 0 ? 1.08 : 0.9), f.curl, w);
  // Trousers: a shaggy feathered sleeve over the top of the leg, ending in a row of rounded feather tips.
  if (ink.trouserLen > 0) {
    const bottom = lerpPt(f.hip, f.ankle, ink.trouserLen);
    const n = dir(d + Math.PI / 2);
    const along = dir(d);
    const tw = w * 2;
    const mid = lerpPt(f.hip, bottom, 0.45);
    const left = quad(add(f.hip, n, tw * 1.1), add(mid, n, tw * 1.35), add(bottom, n, tw * 0.6), 6);
    const right = quad(add(bottom, n, -tw * 0.6), add(mid, n, -tw * 1.25), add(f.hip, n, -tw), 6);
    const tips: Pt[] = [];
    for (let i = 0; i < 3; i++) {
      const a0 = add(bottom, n, tw * 0.6 * (1 - (2 * i) / 3));
      const a1 = add(bottom, n, tw * 0.6 * (1 - (2 * (i + 1)) / 3));
      tips.push(...quad(a0, add(lerpPt(a0, a1, 0.5), along, w * (i === 1 ? 1.2 : 0.8)), a1, 4).slice(1));
    }
    const shape = [...left, ...tips, ...right.slice(1), ...quad(add(f.hip, n, -tw), add(add(f.hip, along, -w), n, 0), add(f.hip, n, tw * 1.1), 4).slice(1)];
    wash(k, shape, ink.trousers, ink.trouserAlpha);
    k.pen.clipped(shape, () => {
      // Feathers in short chevrons down the sleeve.
      for (let r = 0; r < 3; r++) {
        const c = lerpPt(f.hip, bottom, 0.3 + r * 0.25);
        scallops(k, add(c, n, tw * 0.9), add(c, n, -tw * 0.9), 3, -w * 0.5, 1, 0.5);
        scallops(k, add(add(c, n, tw * 0.9), along, 1.5), add(add(c, n, -tw * 0.9), along, 1.5), 3, -w * 0.5, 1, 0.35, '#d9bc94');
      }
    });
    shadeIn(k, shape, [add(f.hip, n, -tw * 0.1), add(f.hip, n, -tw * 2), add(bottom, n, -tw * 2), add(bottom, n, -tw * 0.1)], 4, d + 0.9, 0.9, 0.4);
    k.pen.stroke([...left, ...tips, ...right.slice(1)], 2.4 * k.px, INK, 1, false);
  }
}

/** Paper behind a shape (used under washes that must not show what is behind them). */
export function paper(k: Ink, shape: readonly Pt[]): void {
  k.pen.fill(shape, PAPER_FILL, 1);
}
