import { smoothLoop } from '../seal/art/paint';

/**
 * Plain geometry for the code-drawn bear and fish (no canvas here, so the tests can use it):
 * points, a two-bone IK for the arms, evenly resampled loops, tapered bands along a spine,
 * and the furry silhouette (small V tufts pushed out of an outline).
 */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

export const pt = (x: number, y: number): Pt => ({ x, y });
export const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k });
export const dir = (a: number, len = 1): Pt => ({ x: Math.cos(a) * len, y: Math.sin(a) * len });
export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
export const rotate = (p: Pt, a: number): Pt => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });
export const loop = smoothLoop;

/** An angle in (-PI, PI]. */
export function normA(a: number): number {
  let r = a % (2 * Math.PI);
  if (r <= -Math.PI) r += 2 * Math.PI;
  if (r > Math.PI) r -= 2 * Math.PI;
  return r;
}

/**
 * Two-bone IK: the shoulder angle (absolute) and the elbow's bend (relative) that put the wrist on `w`,
 * the elbow on the side nearer `hint`. Out of reach, the arm points straight at `w`.
 */
export function ik(s: Pt, w: Pt, l1: number, l2: number, hint: Pt): { readonly sa: number; readonly ea: number } {
  const d = Math.min(dist(s, w), l1 + l2 - 1e-3);
  const phi = Math.atan2(w.y - s.y, w.x - s.x);
  const alpha = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const options = [phi + alpha, phi - alpha].map((sa) => {
    const e = add(s, dir(sa, l1));
    const fa = Math.atan2(w.y - e.y, w.x - e.x);
    return { sa, ea: normA(fa - sa), near: dist(e, hint) };
  });
  const best = options[0]!.near <= options[1]!.near ? options[0]! : options[1]!;
  return { sa: best.sa, ea: best.ea };
}

/** Evenly spaced points along a closed loop (n of them, the first one where the loop starts). */
export function resampleLoop(pts: readonly Pt[], n: number): Pt[] {
  const closed = [...pts, pts[0]!];
  const lens = [0];
  for (let i = 1; i < closed.length; i++) lens.push(lens[i - 1]! + dist(closed[i]!, closed[i - 1]!));
  const total = lens[lens.length - 1]!;
  const out: Pt[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const s = (i / n) * total;
    while (j < lens.length - 1 && lens[j]! < s) j++;
    const a = closed[j - 1]!;
    const b = closed[j]!;
    const u = (s - lens[j - 1]!) / ((lens[j]! - lens[j - 1]!) || 1);
    out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  }
  return out;
}

/** Positive when the loop runs clockwise on screen (y down). */
export function signedArea(pts: readonly Pt[]): number {
  let a = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    a += p.x * q.y - q.x * p.y;
  });
  return a / 2;
}

/** Ray-casting point-in-polygon test. */
export function inside(p: Pt, poly: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y || 1e-9) + a.x) hit = !hit;
  }
  return hit;
}

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface Tufts {
  /** Points the outline is resampled to (fixed, so tufts stay put as the shape moves). */
  readonly n: number;
  /** Tuft length, local units. */
  readonly len: number;
  readonly seed: number;
  /** How furry the edge is here, 0..1, from the point and its outward normal. */
  readonly zone?: (p: Pt, out: Pt, u: number) => number;
  /** The tip leans along the outline by this share of its length (fur lying one way). */
  readonly sweep?: number;
}

/**
 * The outline with small pointed tufts of fur pushed out of it, like the cartoon bears' silhouettes:
 * every few points a V spike, its length and spacing seeded so the edge never looks regular.
 */
export function furry(outline: readonly Pt[], o: Tufts): Pt[] {
  const pts = resampleLoop(outline, o.n);
  const sign = signedArea(pts) > 0 ? 1 : -1;
  const n = pts.length;
  const normals = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n]!;
    const b = pts[(i + 1) % n]!;
    const l = dist(a, b) || 1;
    return { x: ((b.y - a.y) / l) * -sign, y: ((b.x - a.x) / l) * sign };
  });
  const push = new Array<number>(n).fill(0);
  const lean = new Array<number>(n).fill(0);
  let i = Math.floor(hash(o.seed) * 3);
  let k = 0;
  while (i < n) {
    const w = 2 + Math.floor(hash(o.seed + k * 3.1) * 3);
    const zone = o.zone ? o.zone(pts[i]!, normals[i]!, i / n) : 1;
    // some stretches stay smooth, so the edge never looks like a saw
    const skip = hash(o.seed + k * 11.3) < 0.3 ? 0.15 : 1;
    const len = o.len * zone * skip * (0.35 + 1.0 * hash(o.seed + k * 7.7) ** 1.5);
    for (let j = -w; j <= w; j++) {
      const idx = (i + j + n) % n;
      // a tuft: steep on the leading side, long on the trailing side
      const f = j <= 0 ? 1 + j / (w * 0.6 + 0.0001) : 1 - j / (w * 1.4 + 0.0001);
      const g = Math.max(0, f);
      push[idx] = Math.max(push[idx]!, len * g ** 1.6);
      lean[idx] = (o.sweep ?? 0.4) * len * g;
    }
    i += w * 2 + 2 + Math.floor(hash(o.seed + k * 5.3) * 5);
    k++;
  }
  return pts.map((p, idx) => {
    const nm = normals[idx]!;
    const t = { x: -nm.y * sign, y: nm.x * sign };
    return { x: p.x + nm.x * push[idx]! + t.x * lean[idx]!, y: p.y + nm.y * push[idx]! + t.y * lean[idx]! };
  });
}

/** A smooth open curve through points (Catmull-Rom), `steps` samples a span. */
export function spline(points: readonly Pt[], steps = 8): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(points[points.length - 1]!);
  return out;
}

/** A point and unit tangent at arc length `s` along a polyline. */
export function along(line: readonly Pt[], s: number): { readonly p: Pt; readonly t: Pt } {
  let rest = Math.max(0, s);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!;
    const b = line[i]!;
    const d = dist(a, b) || 1e-6;
    if (rest <= d || i === line.length - 1) {
      const u = Math.min(1, rest / d);
      return { p: { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, t: { x: (b.x - a.x) / d, y: (b.y - a.y) / d } };
    }
    rest -= d;
  }
  return { p: line[0]!, t: { x: 1, y: 0 } };
}

export const lengthOf = (line: readonly Pt[]): number => line.slice(1).reduce((s, p, i) => s + dist(p, line[i]!), 0);

/** A closed band along a spine, `width(u)` wide at u = 0..1 of its length; round caps at both ends. */
export function bandLoop(spine: readonly Pt[], width: (u: number) => number, cap = 6): Pt[] {
  const total = lengthOf(spine);
  const left: Pt[] = [];
  const right: Pt[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const { p, t } = along(spine, (i / steps) * total);
    const w = width(i / steps) / 2;
    left.push({ x: p.x - t.y * w, y: p.y + t.x * w });
    right.push({ x: p.x + t.y * w, y: p.y - t.x * w });
  }
  const capAt = (c: Pt, from: Pt, to: Pt, out: Pt): Pt[] => {
    const r = dist(from, to) / 2;
    const a0 = Math.atan2(from.y - c.y, from.x - c.x);
    const aOut = Math.atan2(out.y, out.x);
    let sweep = normA(aOut - a0);
    sweep = sweep > 0 ? Math.PI : -Math.PI;
    return Array.from({ length: cap - 1 }, (_, k) => add(c, dir(a0 + (sweep * (k + 1)) / cap, r)));
  };
  const end = along(spine, total);
  const start = along(spine, 0);
  return [
    ...left,
    ...capAt(end.p, left[steps]!, right[steps]!, end.t),
    ...[...right].reverse(),
    ...capAt(start.p, right[0]!, left[0]!, scale(start.t, -1)),
  ];
}
