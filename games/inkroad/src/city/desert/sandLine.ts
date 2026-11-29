import { A_LAT_PLAYED, GAME_PACE, PX_PER_M, R_MIN } from '../../sim/kinematics';
import type { Pt } from '../../sim/types';
import type { SandGrid } from './sandGround';
import { sandClear } from './sandGround';
import type { SandLine } from './sandTypes';

/**
 * The line a vehicle drives over the sand: the grid path pulled straight where the sand allows, every corner rounded
 * into an arc no tighter than a lorry turns, sampled with its heading and the speed a driver takes on it. Pure.
 */
/** A graded desert track (about 40 km/h, slower than a road), played at the game's pace: the shift is home by eight. */
export const SAND_SPEED = (40 / 3.6) * PX_PER_M * GAME_PACE;
/** The arc a corner is rounded into, wanted and least (a bus turns about a 12 m circle). */
const ARC = 12 * PX_PER_M;
export const ARC_LEAST = R_MIN * 1.05;
/**
 * A track's centre line turns wider: each way keeps KEEP px to its right of it and still turns no tighter than a car.
 * 8: the two ways are 16 apart (a lorry is 9 wide), so two meeting at a site's gate pass with room as they turn.
 */
export const KEEP = 8;
const CENTRE_LEAST = ARC_LEAST + KEEP;
export const SAND_SAMPLE = 2;

/** Drop the corners the sand lets a driver cut: from each point, the furthest one in a straight clear line. */
export function pullStraight(g: SandGrid, pts: readonly Pt[]): Pt[] {
  if (pts.length <= 2) return [...pts];
  const out: Pt[] = [pts[0]!];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !sandClear(g, pts[i]!, pts[j]!)) j--;
    out.push(pts[j]!);
    i = j;
  }
  return out;
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const len = (a: Pt): number => Math.hypot(a.x, a.y);
const unit = (a: Pt): Pt => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };

/** Drop points closer than a px to the one before (a fillet needs a direction on both sides). */
function distinct(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) if (!out.length || len(sub(p, out[out.length - 1]!)) > 1) out.push(p);
  return out;
}

/** The arc a corner needs for its turn: legs too short for the least arc lose the corner (the line runs straight past it). */
function roomy(raw: readonly Pt[], keepFirst: boolean, least: number): Pt[] {
  const pts = [...raw];
  for (let i = 1; i < pts.length - 1;) {
    // The first corner sets the heading the car already has (`keepFirst`): the next corner gives way instead.
    const at = keepFirst && i === 1 && pts.length > 3 ? 2 : i;
    const u = sub(pts[i]!, pts[i - 1]!), v = sub(pts[i + 1]!, pts[i]!);
    const cos = (u.x * v.x + u.y * v.y) / ((len(u) || 1) * (len(v) || 1));
    const turn = Math.acos(Math.max(-1, Math.min(1, cos)));
    const room = Math.min(len(u) * (i === 1 ? 1 : 0.5), len(v) * (i === pts.length - 2 ? 1 : 0.5));
    if (turn > 0.01 && room < least * Math.tan(turn / 2) && (at !== i || !keepFirst || i !== 1 || pts.length > 3)) { pts.splice(at, 1); i = Math.max(1, i - 1); continue; }
    i++;
  }
  return pts;
}

/** Each corner rounded into a circular arc: as wide as `most` (ARC), narrower where the legs beside it are short. */
export function rounded(raw: readonly Pt[], keepFirst = false, least = ARC_LEAST, most = ARC): Pt[] {
  const pts = roomy(distinct(raw), keepFirst, least);
  if (pts.length < 3) return pts;
  const legs = pts.slice(1).map((p, i) => len(sub(p, pts[i]!)));
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length - 1; i++) {
    const u = unit(sub(pts[i]!, pts[i - 1]!)), v = unit(sub(pts[i + 1]!, pts[i]!));
    const turn = Math.acos(Math.max(-1, Math.min(1, u.x * v.x + u.y * v.y)));
    if (turn < 0.01) { out.push(pts[i]!); continue; }
    const room = Math.min(legs[i - 1]! * (i === 1 ? 1 : 0.5), legs[i]! * (i === pts.length - 2 ? 1 : 0.5));
    const r = Math.max(least, Math.min(most, room / Math.tan(turn / 2)));
    const t = r * Math.tan(turn / 2);
    const a = { x: pts[i]!.x - u.x * t, y: pts[i]!.y - u.y * t };
    const side = u.x * v.y - u.y * v.x > 0 ? 1 : -1;
    const centre = { x: a.x - u.y * r * side, y: a.y + u.x * r * side };
    const a0 = Math.atan2(a.y - centre.y, a.x - centre.x);
    const n = Math.max(2, Math.ceil((turn * r) / SAND_SAMPLE));
    for (let k = 0; k <= n; k++) {
      const ang = a0 + side * turn * (k / n);
      out.push({ x: centre.x + Math.cos(ang) * r, y: centre.y + Math.sin(ang) * r });
    }
  }
  out.push(pts[pts.length - 1]!);
  return distinct(out);
}

/** A track's centre line: the grid path's corners rounded wide enough for both ways beside it. */
export const centreLine = (pts: readonly Pt[]): Pt[] => rounded(pts, false, CENTRE_LEAST);

/** The same line moved sideways, to the right of its way (two vehicles meeting on a track keep apart). */
export function keepRight(pts: readonly Pt[], by: number): Pt[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!;
    const t = unit(sub(b, a));
    return { x: p.x - t.y * by, y: p.y + t.x * by };
  });
}

/** Sampled every SAND_SAMPLE px with heading and the corner speed (√(a·R) on the arc through each sample). */
export function sampleLine(pts: readonly Pt[], vmax = SAND_SPEED): SandLine {
  const total = pts.slice(1).reduce((n, p, i) => n + len(sub(p, pts[i]!)), 0);
  const n = Math.max(2, Math.ceil(total / SAND_SAMPLE) + 1);
  const xs = new Float32Array(n), ys = new Float32Array(n), hs = new Float32Array(n), caps = new Float32Array(n);
  let seg = 0, run = 0;
  for (let k = 0; k < n; k++) {
    const want = (total * k) / (n - 1);
    while (seg < pts.length - 2 && run + len(sub(pts[seg + 1]!, pts[seg]!)) < want) { run += len(sub(pts[seg + 1]!, pts[seg]!)); seg++; }
    const a = pts[seg]!, b = pts[Math.min(pts.length - 1, seg + 1)]!;
    const l = len(sub(b, a)) || 1;
    const f = Math.max(0, Math.min(1, (want - run) / l));
    xs[k] = a.x + (b.x - a.x) * f; ys[k] = a.y + (b.y - a.y) * f;
  }
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
    hs[k] = Math.atan2(ys[b]! - ys[a]!, xs[b]! - xs[a]!);
  }
  unwrap(hs);
  for (let k = 0; k < n; k++) caps[k] = Math.min(vmax, Math.sqrt(A_LAT_PLAYED * radiusAt(xs, ys, k)));
  return { xs, ys, hs, caps, len: total };
}

/** Headings without jumps of a whole turn, so a played heading eases across ±π. */
function unwrap(hs: Float32Array): void {
  for (let k = 1; k < hs.length; k++) {
    let d = hs[k]! - hs[k - 1]!;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    hs[k] = hs[k - 1]! + d;
  }
}

/** The radius of the circle through three samples a little apart (straight: a long way). */
function radiusAt(xs: Float32Array, ys: Float32Array, k: number): number {
  const span = 4;
  const i = Math.max(0, k - span), j = Math.min(xs.length - 1, k + span);
  if (j - i < 2) return 1e6;
  const m = Math.floor((i + j) / 2);
  const ax = xs[i]!, ay = ys[i]!, bx = xs[m]!, by = ys[m]!, cx = xs[j]!, cy = ys[j]!;
  const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(cross) < 1e-6) return 1e6;
  const ab = Math.hypot(bx - ax, by - ay), bc = Math.hypot(cx - bx, cy - by), ca = Math.hypot(ax - cx, ay - cy);
  return (ab * bc * ca) / (2 * Math.abs(cross));
}

/** Pose at a distance along a sampled line. */
export function poseOn(l: SandLine, s: number, out: { x: number; y: number; a: number }): void {
  const f = Math.max(0, Math.min(l.xs.length - 1, (s / Math.max(1e-6, l.len)) * (l.xs.length - 1)));
  const i = Math.floor(f), j = Math.min(l.xs.length - 1, i + 1), t = f - i;
  out.x = l.xs[i]! + (l.xs[j]! - l.xs[i]!) * t;
  out.y = l.ys[i]! + (l.ys[j]! - l.ys[i]!) * t;
  out.a = l.hs[i]! + (l.hs[j]! - l.hs[i]!) * t;
}

/** The corner speed at a distance along. */
export const capOn = (l: SandLine, s: number): number => l.caps[Math.max(0, Math.min(l.caps.length - 1, Math.round((s / Math.max(1e-6, l.len)) * (l.caps.length - 1))))]!;

/** The line as points again (for wear, and the view's debugging). */
export const pointsOf = (l: SandLine): Pt[] => Array.from(l.xs, (x, i) => ({ x, y: l.ys[i]! }));
