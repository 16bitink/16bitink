import { angleTo, arc, csc, LOOP, segAt, straight, turning, type Pose, type Seg } from './drivePath';
import { R_MIN } from './kinematics';
import type { Pt } from './types';

/**
 * The track a car turning round at a dead end takes in the sim (src/sim/nodeBuild.ts): a forward U where the two
 * lanes lie 2 R_MIN apart, else a three-point turn. It gives the turn its place and length for the sim's one car at
 * a time; the drawn car plays a Reeds–Shepp turn planned on the road's ground (src/sim/turning.ts). Pure.
 */

/** A parallel S may turn this much more than its two bends (rad). */
const SKEW_SLACK = 0.15;
/** Sideways px below which two poses share a line. */
const SAME_LINE = 0.5;
/** Bisection steps for the three-point turn's first leg. */
const K_STEPS = 40;

const endOf = (segs: readonly Seg[], fallback: Pose): Pose => {
  const s = segs[segs.length - 1];
  if (!s) return fallback;
  const e = segAt(s, s.len);
  return { x: e.x, y: e.y, a: s.dir > 0 ? e.h : e.h + Math.PI };
};

/** Lane line through `line` with heading `a`: px sideways of point p from it. */
const sideOf = (line: Pt, a: number, p: Pt): number => (p.x - line.x) * -Math.sin(a) + (p.y - line.y) * Math.cos(a);

/** From a pose to another: a straight when they share a line, else the gentler of the forward and reverse CSC words. */
function onto(from: Pose, to: Pose): Seg[] {
  if (Math.abs(sideOf(from, from.a, to)) < SAME_LINE && Math.abs(angleTo(from.a, to.a)) < 1e-3) return [straight(from.x, from.y, from.a, to)];
  const ahead = (to.x - from.x) * Math.cos(from.a) + (to.y - from.y) * Math.sin(from.a) >= 0;
  const first = csc(from, to, R_MIN, ahead ? 1 : -1);
  if (turning(first) <= LOOP) return first;
  const other = csc(from, to, R_MIN, ahead ? -1 : 1);
  return turning(other) < turning(first) ? other : first;
}

/** Forward, back and forward again on R_MIN arcs ending facing the other way `d` px to its side. */
function kTurnTo(from: Pose, d: number): Seg[] {
  const way = d < 0 ? -1 : 1;
  const legs = (t: number): Seg[] => {
    const out: Seg[] = [];
    let p: Pose = from;
    for (const [turn, dir] of [[t, 1], [Math.PI - 2 * t, -1], [t, 1]] as const) {
      const s = arc(p.x, p.y, dir > 0 ? p.a : p.a + Math.PI, way * turn, R_MIN, dir);
      out.push(s);
      p = endOf([s], p);
    }
    return out;
  };
  let lo = 0.05, hi = Math.PI / 2 - 0.01;
  for (let i = 0; i < K_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (way * sideOf(from, from.a, endOf(legs(mid), from)) < Math.abs(d)) lo = mid; else hi = mid;
  }
  return legs((lo + hi) / 2);
}

/** Px of each constant-curvature piece a head's eased turn is laid in. */
const PIECE = 0.5;
/** Share of a head's swings away, and of its loop, made in clothoids: the wheels wind from lock to lock, never jump. */
const SWING_SHARE = 1;
const LOOP_SHARE = 0.2;
/** Bisection steps for a head's first swing. */
const HEAD_STEPS = 40;

/** Curvature `s` px into a clothoid-arc-clothoid of `turn` rad at arc radius r, `len` long (ramps, holds, ramps back). */
function easedK(s: number, turn: number, r: number, len: number, share: number): number {
  const kc = Math.sign(turn) / r, lc = share * Math.abs(turn) * r;
  return kc * Math.min(1, s / lc, (len - s) / lc);
}

/** A clothoid-arc-clothoid turn of `turn` rad from a pose, as short constant-curvature pieces (drawn wheels follow it). */
function easedTurn(from: Pose, turn: number, r: number, share: number): Seg[] {
  const len = Math.abs(turn) * r * (1 + share);
  const n = Math.max(2, Math.ceil(len / PIECE));
  const out: Seg[] = [];
  let p = from;
  for (let i = 0; i < n; i++) {
    const s: Seg = { x: p.x, y: p.y, h: p.a, k: easedK(((i + 0.5) * len) / n, turn, r, len, share), len: len / n, dir: 1 };
    out.push(s);
    p = endOf([s], p);
  }
  return out;
}

/** The head's three eased turns for a first swing of `alpha` rad: away from the lane back, round towards it, away again. */
function headTurns(from: Pose, way: number, alpha: number): Seg[] {
  const out: Seg[] = [];
  let p = from;
  for (const [turn, share] of [[-way * alpha, SWING_SHARE], [way * (Math.PI + 2 * alpha), LOOP_SHARE], [-way * alpha, SWING_SHARE]] as const) {
    const segs = easedTurn(p, turn, R_MIN, share);
    out.push(...segs);
    p = endOf(segs, p);
  }
  return out;
}

/**
 * Round a cul-de-sac's turning head, all forward and never sharper than R_MIN: a little away from the lane back, a
 * loop towards it, and a little away again to land in it (right, left, right in right-hand traffic), each turn eased
 * in and out so the wheels wind at a car's rate. The swing is sized so it lands `d` px to the side. Lanes under 2 R_MIN apart.
 */
export function headLoop(from: Pose, d: number): Seg[] {
  const way = d < 0 ? -1 : 1;
  const side = (alpha: number): number => way * sideOf(from, from.a, endOf(headTurns(from, way, alpha), from));
  let lo = 0, hi = Math.PI / 2;
  for (let i = 0; i < HEAD_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (side(mid) > Math.abs(d)) lo = mid; else hi = mid;
  }
  return headTurns(from, way, (lo + hi) / 2);
}

/**
 * Turning round where a road ends, from the end of one lane to the start of the lane back. `three` says which. At a
 * turning head (`head`, a street's dead end: src/sim/turningHead.ts) it loops round forwards, as real culs-de-sac let.
 */
export function turnRound(from: Pose, to: Pose, head = false): { segs: Seg[]; three: boolean } {
  const d = sideOf(from, from.a, to);
  if (head && Math.abs(d) < 2 * R_MIN) {
    const loop = headLoop(from, d);
    // The loop lands on the lane back by symmetry: drop the empty join (a zero-length reverse would read as a cusp).
    return { segs: [...loop, ...onto(endOf(loop, from), to).filter((g) => g.len > 1e-6)], three: false };
  }
  if (Math.abs(d) >= 2 * R_MIN) {
    const u = csc(from, to, R_MIN, 1);
    if (turning(u) <= Math.PI + SKEW_SLACK) return { segs: u, three: false };
  }
  const k = kTurnTo(from, d);
  return { segs: [...k, ...onto(endOf(k, from), to)], three: true };
}
